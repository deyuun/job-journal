// VITE_API_URL is set on Vercel, and local development falls back to port 4000
export const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

// fetch, but it always sends the login cookie along. Every call to our own
// API goes through this
export function apiFetch(url: string, options: RequestInit = {}): Promise<Response> {
  return fetch(url, {...options, credentials: "include"});
}

// The message the server sent with a failed request, or the fallback when
// the reply has none
export async function errorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const body = await res.json();
    if (typeof body.error === "string") {
      return body.error;
    }
  } catch {
    // The reply wasn't JSON, so use the fallback
  }
  return fallback;
}