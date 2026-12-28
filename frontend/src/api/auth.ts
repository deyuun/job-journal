import { createAuthClient } from "better-auth/react";
import { emailOTPClient } from "better-auth/client/plugins";
// import { BASE_URL } from "./client";

// The one place that talks to Better Auth. Components never see the library,
// only the small functions below
export const authClient = createAuthClient({
  baseURL: window.location.origin,
  // Lets the browser keep and send the login cookie, even though the API
  // is at a different address from the page
  fetchOptions: { credentials: "include" },
  plugins: [emailOTPClient()],
});

type AuthResult = { ok: boolean; error: string };

// Asks the server to email a 6-digit code
export async function requestCode(email: string): Promise<AuthResult> {
  try {
    const { error } = await authClient.emailOtp
      .sendVerificationOtp({ 
        email, 
        type: "sign-in" 
      });

    if (error) {
      if (error.status === 429) {
        let message = "Too many tries. Wait a minute and try again.";
        if (error.message) {
          message = error.message;
        }
        return { ok: false, error: message };
      }
      return { 
        ok: false, 
        error: "Couldn't send a code. Check the address and try again." 
      };
    }
  } catch {
    return { 
      ok: false, 
      error: "Couldn't reach the server. Try again in a moment." 
    };
  }

  return { 
    ok: true, 
    error: "" 
  };
}

// Checks the code, and signs the person in if it's right
export async function signInWithCode(email: string, code: string): Promise<AuthResult> {
  try {
    const { error } = await authClient.signIn
      .emailOtp({ 
        email, 
        otp: code 
      });

    if (error) {
      if (error.status === 429) {
        return { 
          ok: false, 
          error: "Too many tries. Wait a minute and try again." 
        };
      }
      return { 
        ok: false, 
        error: "That code didn't work. It may have expired, so ask for a new one." 
      };
    }
  } catch {
    return { 
      ok: false, 
      error: "Couldn't reach the server. Try again in a moment." 
    };
  }

  return { ok: true, error: "" };
}

export async function signOutUser(): Promise<void> {
  await authClient.signOut();
}

// Deletes the signed-in person's account and everything in it
export async function deleteAccount(): Promise<AuthResult> {
  try {
    const { error } = await authClient.deleteUser();

    if (error) {
      // The server refuses when the sign in is more than about a day old
      return {
        ok: false,
        error:
          "Couldn't delete the account. Sign out, sign in again, and try once more.",
      };
    }
  } catch {
    return {
      ok: false,
      error: "Couldn't reach the server. Try again in a moment.",
    };
  }

  return { ok: true, error: "" };
}