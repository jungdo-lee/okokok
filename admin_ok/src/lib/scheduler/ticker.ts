import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getHandler } from './handlers';
import { getNextRunAt } from './cron-utils';
import { sendNotification } from '@/lib/notification/service';
import type { SchedulerJob } from '@/types/scheduler';

const INSTANCE_ID = `worker-${process.pid}-${Date.now()}`;

class Ticker {
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private running = false;
  private tickIntervalMs: number;

  constructor(tickIntervalSeconds: number = 60) {
    this.tickIntervalMs = tickIntervalSeconds * 1000;
  }

  start() {
    if (this.intervalId) return;
    console.log(`[Scheduler] Ticker starting (instance: ${INSTANCE_ID}, interval: ${this.tickIntervalMs}ms)`);
    this.tick();
    this.intervalId = setInterval(() => this.tick(), this.tickIntervalMs);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log(`[Scheduler] Ticker stopped (instance: ${INSTANCE_ID})`);
    }
  }

  private async tick() {
    if (this.running) return;
    this.running = true;

    try {
      const supabase = createAdminSupabaseClient();

      // Upsert heartbeat
      await supabase
        .from('scheduler_heartbeat')
        .upsert({
          id: INSTANCE_ID,
          last_heartbeat: new Date().toISOString(),
          started_at: new Date().toISOString(),
          metadata: { pid: process.pid },
        });

      // Query due jobs
      const now = new Date().toISOString();
      const { data: dueJobs } = await supabase
        .from('scheduler_job')
        .select('*')
        .eq('is_active', true)
        .lte('next_run_at', now)
        .order('next_run_at', { ascending: true })
        .limit(10);

      if (!dueJobs?.length) {
        this.running = false;
        return;
      }

      for (const job of dueJobs) {
        await this.executeJob(job as SchedulerJob, 'SCHEDULER');
      }
    } catch (err) {
      console.error('[Scheduler] Tick error:', err);
    } finally {
      this.running = false;
    }
  }

  async executeJob(job: SchedulerJob, triggeredBy: 'SCHEDULER' | 'MANUAL'): Promise<number | null> {
    const supabase = createAdminSupabaseClient();

    // Use update with a guard to avoid double execution
    const lockGuard = new Date().toISOString();
    const { data: updated } = await supabase
      .from('scheduler_job')
      .update({ last_run_at: lockGuard })
      .eq('id', job.id)
      .eq('last_run_at', job.last_run_at ?? null as unknown as string)
      .select('id')
      .single();

    if (!updated && triggeredBy === 'SCHEDULER') {
      // Another instance already picked this up
      return null;
    }

    // Create execution record
    const { data: execution } = await supabase
      .from('scheduler_execution')
      .insert({
        job_id: job.id,
        status: 'RUNNING',
        triggered_by: triggeredBy,
      })
      .select('id')
      .single();

    if (!execution) return null;

    const executionId = execution.id;
    const startTime = Date.now();

    const handler = getHandler(job.job_type);
    if (!handler) {
      await this.finishExecution(executionId, startTime, 'FAILED', null, `Unknown job type: ${job.job_type}`, job.name);
      await this.updateNextRun(job);
      return executionId;
    }

    // Execute with timeout
    try {
      const timeoutMs = (job.timeout_seconds || 300) * 1000;
      const result = await Promise.race([
        handler.execute(job),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('TIMEOUT')), timeoutMs)
        ),
      ]);

      const status = result.success ? 'SUCCESS' : 'FAILED';
      await this.finishExecution(executionId, startTime, status, result.data ?? null, result.success ? null : result.message ?? null, job.name);
    } catch (err) {
      const isTimeout = err instanceof Error && err.message === 'TIMEOUT';
      const status = isTimeout ? 'TIMEOUT' : 'FAILED';
      const errorMessage = err instanceof Error ? err.message : String(err);

      // Retry logic
      const { data: currentExec } = await supabase
        .from('scheduler_execution')
        .select('retry_count')
        .eq('id', executionId)
        .single();

      const retryCount = (currentExec?.retry_count || 0) + 1;

      if (!isTimeout && retryCount <= job.max_retries) {
        await supabase
          .from('scheduler_execution')
          .update({ retry_count: retryCount })
          .eq('id', executionId);

        // Wait and retry
        await new Promise(resolve => setTimeout(resolve, job.retry_delay_seconds * 1000));
        try {
          const retryResult = await handler.execute(job);
          const retryStatus = retryResult.success ? 'SUCCESS' : 'FAILED';
          await this.finishExecution(executionId, startTime, retryStatus, retryResult.data ?? null, retryResult.success ? null : retryResult.message ?? null, job.name);
        } catch (retryErr) {
          await this.finishExecution(executionId, startTime, 'FAILED', null, retryErr instanceof Error ? retryErr.message : String(retryErr), job.name);
        }
      } else {
        await this.finishExecution(executionId, startTime, status, null, errorMessage, job.name);
      }
    }

    await this.updateNextRun(job);
    return executionId;
  }

  private async finishExecution(
    executionId: number,
    startTime: number,
    status: string,
    result: Record<string, unknown> | null,
    errorMessage: string | null,
    jobName?: string,
  ) {
    const supabase = createAdminSupabaseClient();
    const now = new Date().toISOString();
    const durationMs = Date.now() - startTime;

    await supabase
      .from('scheduler_execution')
      .update({
        status,
        finished_at: now,
        duration_ms: durationMs,
        result: result || undefined,
        error_message: errorMessage || undefined,
      })
      .eq('id', executionId);

    // Notify SUPERADMINs on failure/timeout
    if (status === 'FAILED' || status === 'TIMEOUT') {
      const eventType = status === 'TIMEOUT' ? 'JOB_TIMEOUT' : 'JOB_FAILED';
      sendNotification({
        event_type: eventType,
        title: `스케줄러 작업 ${status === 'TIMEOUT' ? '타임아웃' : '실패'}`,
        body: `${jobName || '작업'}이(가) ${status === 'TIMEOUT' ? '시간 초과' : '실패'}했습니다.${errorMessage ? ` 오류: ${errorMessage.slice(0, 100)}` : ''}`,
        link: '/scheduler',
        metadata: { execution_id: executionId, job_name: jobName, error: errorMessage },
      }).catch(() => {});
    }
  }

  private async updateNextRun(job: SchedulerJob) {
    const supabase = createAdminSupabaseClient();
    const nextRun = getNextRunAt(job.cron_expression);

    await supabase
      .from('scheduler_job')
      .update({
        next_run_at: nextRun ? nextRun.toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', job.id);
  }
}

let tickerInstance: Ticker | null = null;

export function getTickerInstance(tickIntervalSeconds?: number): Ticker {
  if (!tickerInstance) {
    tickerInstance = new Ticker(tickIntervalSeconds);
  }
  return tickerInstance;
}

export { Ticker };
