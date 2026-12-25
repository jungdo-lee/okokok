import type { SchedulerJob, JobResult } from '@/types/scheduler';
import type { JobHandler } from './index';

export const httpCallHandler: JobHandler = {
  async execute(job: SchedulerJob): Promise<JobResult> {
    const url = job.config.url as string;
    const method = (job.config.method as string) || 'GET';
    const headers = (job.config.headers as Record<string, string>) || {};
    const body = job.config.body as string | undefined;

    if (!url) {
      return { success: false, message: 'URL이 설정되지 않았습니다.' };
    }

    const fetchOptions: RequestInit = {
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
    };

    if (body && method !== 'GET' && method !== 'HEAD') {
      fetchOptions.body = typeof body === 'string' ? body : JSON.stringify(body);
    }

    const response = await fetch(url, fetchOptions);
    const responseText = await response.text();
    const truncated = responseText.length > 1000 ? responseText.slice(0, 1000) + '...' : responseText;

    return {
      success: response.ok,
      message: `HTTP ${response.status} ${response.statusText}`,
      data: {
        status: response.status,
        statusText: response.statusText,
        body: truncated,
      },
    };
  },
};
