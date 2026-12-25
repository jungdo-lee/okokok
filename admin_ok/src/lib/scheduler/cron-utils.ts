import { Cron } from 'croner';

export function getNextRunAt(cronExpression: string): Date | null {
  try {
    const job = new Cron(cronExpression);
    const next = job.nextRun();
    return next ?? null;
  } catch {
    return null;
  }
}

export function getNextRuns(cronExpression: string, count: number = 5): Date[] {
  try {
    const job = new Cron(cronExpression);
    const runs: Date[] = [];
    let prev: Date | null = null;
    for (let i = 0; i < count; i++) {
      const next: Date | null = prev ? job.nextRun(prev) : job.nextRun();
      if (!next) break;
      runs.push(next);
      prev = new Date(next.getTime() + 1000);
    }
    return runs;
  } catch {
    return [];
  }
}

export function isValidCron(cronExpression: string): boolean {
  try {
    new Cron(cronExpression);
    return true;
  } catch {
    return false;
  }
}

export function describeCron(cronExpression: string): string {
  try {
    const parts = cronExpression.trim().split(/\s+/);
    if (parts.length < 5 || parts.length > 6) return cronExpression;

    const [minute, hour, dayOfMonth, month, dayOfWeek] = parts;

    const dayNames: Record<string, string> = {
      '0': '일요일', '1': '월요일', '2': '화요일', '3': '수요일',
      '4': '목요일', '5': '금요일', '6': '토요일', '7': '일요일',
    };

    // Every minute
    if (minute === '*' && hour === '*' && dayOfMonth === '*' && month === '*' && dayOfWeek === '*') {
      return '매분 실행';
    }

    // Every N minutes
    if (minute.startsWith('*/') && hour === '*') {
      return `${minute.slice(2)}분마다 실행`;
    }

    // Every hour
    if (minute !== '*' && hour === '*' && dayOfMonth === '*' && month === '*' && dayOfWeek === '*') {
      return `매시간 ${minute}분에 실행`;
    }

    // Every N hours
    if (hour.startsWith('*/')) {
      return `${hour.slice(2)}시간마다 실행`;
    }

    // Daily at specific time
    if (minute !== '*' && hour !== '*' && dayOfMonth === '*' && month === '*' && dayOfWeek === '*') {
      return `매일 ${hour.padStart(2, '0')}:${minute.padStart(2, '0')}에 실행`;
    }

    // Weekly on specific day
    if (dayOfMonth === '*' && month === '*' && dayOfWeek !== '*') {
      const day = dayNames[dayOfWeek] || `${dayOfWeek}요일`;
      return `매주 ${day} ${hour.padStart(2, '0')}:${minute.padStart(2, '0')}에 실행`;
    }

    // Monthly on specific day
    if (dayOfMonth !== '*' && month === '*' && dayOfWeek === '*') {
      return `매월 ${dayOfMonth}일 ${hour.padStart(2, '0')}:${minute.padStart(2, '0')}에 실행`;
    }

    return cronExpression;
  } catch {
    return cronExpression;
  }
}
