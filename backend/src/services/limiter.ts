// Makes a counter that allows maxCalls per person in each window.
// It's kept in memory and resets when the server restarts, which is fine for a safety net
export function makeLimiter(windowMs: number, maxCalls: number) {
  const recentCalls = new Map<string, number[]>();

  return function take(userId: string): boolean {
    const now = Date.now();
    const earlier = recentCalls.get(userId) ?? [];

    // Forget calls that are older than the window
    const stillCounting = earlier.filter((time) => now - time < windowMs);

    if (stillCounting.length >= maxCalls) {
      recentCalls.set(userId, stillCounting);
      return false;
    }

    stillCounting.push(now);
    recentCalls.set(userId, stillCounting);
    return true;
  };
}