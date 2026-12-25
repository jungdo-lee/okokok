export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const enabled = process.env.SCHEDULER_ENABLED === 'true';
    if (!enabled) {
      console.log('[Scheduler] Disabled via SCHEDULER_ENABLED env var');
      return;
    }

    const tickInterval = parseInt(process.env.SCHEDULER_TICK_INTERVAL || '60', 10);
    const { getTickerInstance } = await import('@/lib/scheduler/ticker');
    const ticker = getTickerInstance(tickInterval);
    ticker.start();

    const shutdown = () => {
      console.log('[Scheduler] Shutting down...');
      ticker.stop();
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  }
}
