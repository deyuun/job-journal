// How many AI calls one user can make in a time window.

import { makeLimiter } from "./limiter.js";

// Kept in memory: it resets when the server restarts, which is fine for a safety net
const WINDOW_MS = 60 * 60 * 1000; // 1 hour
const MAX_CALLS = 30;

// user id -> the times of their recent AI calls
const recentCalls = new Map<string, number[]>();

// 30 AI calls an hour for each person
export const takeAiTurn = makeLimiter(WINDOW_MS, MAX_CALLS);