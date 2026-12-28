// Every call to our own server starts with /api. In development Vite forwards
// it to the backend, and in production Vercel forwards it to Render, so the
// browser only ever talks to the address of the page itself
export const BASE_URL = "/api";

// Called when the server says nobody is signed in any more. The app sets this
let onSessionEnded: (() => void) | null = null;

export function setSessionEndedHandler(handler: (() => void) | null) {
  onSessionEnded = handler;
}

// fetch, but it always sends the login cookie along. Every call to our own
// API goes through this
export async function apiFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const response = await fetch(url, { ...options, credentials: "include" });

  if (response.status === 401 && onSessionEnded !== null) {
    onSessionEnded();
  }

  return response;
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