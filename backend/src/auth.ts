import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { APIError, betterAuth } from "better-auth";
import { database } from "./db/index.js";
import { emailOTP } from "better-auth/plugins";
import { sendForReal, sendLoginCode } from "./services/email.js";
import * as schema from "./db/schema.js";
import { deleteAccountData } from "./services/account.js";
import { takeCodeFor, takeDailySend } from "./services/emailLimits.js";
import { createAuthMiddleware } from "better-auth/api";

const baseURL = process.env.BETTER_AUTH_URL;
const secret = process.env.BETTER_AUTH_SECRET;
const frontendUrl = process.env.FRONTEND_URL;

// Stop at startup, with a clear message, if something is missing
if (!baseURL || !secret || !frontendUrl) {
  throw new Error("Set BETTER_AUTH_URL, BETTER_AUTH_SECRET, and FRONTEND_URL in .env");
}

// Runs before a code is made, so the person sees why it was refused.
// The limits only count when emails are really sent
const checkEmailLimits = createAuthMiddleware(async (ctx) => {
  if (ctx.path !== "/email-otp/send-verification-otp" || !sendForReal) {
    return;
  }

  const email = String(ctx.body?.email).toLowerCase();

  if (takeCodeFor(email) === false) {
    throw new APIError("TOO_MANY_REQUESTS", {
      message: "Too many codes for this address. Try again in an hour.",
    });
  }
  if (takeDailySend("all") === false) {
    throw new APIError("TOO_MANY_REQUESTS", {
      message: "Too many sign-in codes today. Try again tomorrow.",
    });
  }
});

export const auth = betterAuth({
  database: drizzleAdapter(database, { provider: "pg", schema }),
  baseURL,
  secret,
  // The addresses allowed to call the auth routes
  trustedOrigins: [frontendUrl],
  hooks: { before: checkEmailLimits },
  plugins: [
    emailOTP({
      otpLength: 6,
      // 5 minutes, in seconds
      expiresIn: 300,
      // Wrong guesses before the code is locked
      allowedAttempts: 3,
      // The code is stored scrambled, so a copy of the database doesn't reveal valid codes
      storeOTP: "hashed",
      async sendVerificationOTP({ email, otp }) {
        // Wait for the email before replying. Vercel pauses the server right
        // after it replies, which cut the email off halfway
        try {
          await sendLoginCode(email, otp);
        } catch (error) {
          console.error("Sending the login code failed:", error);
        }
      },
    }),
  ],
  rateLimit: {
    enabled: true,
    window: 60,
    max: 30,
    customRules: {
      "/email-otp/send-verification-otp": { 
        window: 60, max: 3 
      },
      "/sign-in/email-otp": { 
        window: 60, max: 5 
      },
    },
  },
  advanced: {
    ipAddress: { ipAddressHeaders: ["x-forwarded-for"] },
  },
  session: {
    // 30 days, and it renews when the person is active (checked once a day)
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  user: {
    deleteUser: {
      enabled: true,
      // Runs before the account is removed, so nothing is left behind
      beforeDelete: async (user) => {
        await deleteAccountData(user.id);
      },
    },
  },
  
});