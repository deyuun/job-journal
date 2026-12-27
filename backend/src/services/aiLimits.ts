// How many AI calls one user can make in a time window.
// Kept in memory: it resets when the server restarts, which is fine for a safety net
const WINDOW_MS = 60 * 60 * 1000; // 1 hour
const MAX_CALLS = 30;

// user id -> the times of their recent AI calls
const recentCalls = new Map<string, number[]>();

export function takeAiTurn(userId: string): boolean {
  const now = Date.now();
  const earlier = recentCalls.get(userId) ?? [];

  // Forget calls that are older than the window
  const stillCounting = earlier.filter((time) => now - time < WINDOW_MS);

  if (stillCounting.length >= MAX_CALLS) {
    recentCalls.set(userId, stillCounting);
    return false;
  }

  stillCounting.push(now);
  recentCalls.set(userId, stillCounting);
  return true;
}