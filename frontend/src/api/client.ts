// VITE_API_URL is set on Vercel, and local development falls back to port 4000
export const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

// fetch, but it always sends the login cookie along. Every call to our own
// API goes through this
export function apiFetch(url: string, options: RequestInit = {}): Promise<Response> {
  return fetch(url, {...options, credentials: "include"});
}