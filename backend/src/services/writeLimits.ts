import { makeLimiter } from "./limiter.js";

// 100 new entries an hour is far more than anyone files by hand
export const takeNewApplication = makeLimiter(60 * 60 * 1000, 100);

// An import happens once, when a guest signs in
export const takeImport = makeLimiter(60 * 60 * 1000, 5);