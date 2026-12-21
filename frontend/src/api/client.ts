// VITE_API_URL is set on Vercel, and local development falls back to port 4000
export const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";