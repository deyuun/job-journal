import { makeLimiter } from "./limiter.js";

// 5 codes an hour for the same address, so nobody can flood one inbox
export const takeCodeFor = makeLimiter(60 * 60 * 1000, 5);

// A daily budget for the whole app, safely under Resend's free limit of 100
export const takeDailySend = makeLimiter(24 * 60 * 60 * 1000, 90);