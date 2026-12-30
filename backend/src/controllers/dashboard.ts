import type { Request, Response } from "express";
import { currentUserId } from "../middleware/requireUser.js";
import { getDashboardNumbers, getResponses, type Period } from "../services/dashboard.js";
import { getSavedSummary, writeSummary } from "../services/summary.js";
import { takeAiTurn } from "../services/aiLimit.js";

// GET /dashboard
export async function showDashboard(_req: Request, res: Response) {
  const userId = currentUserId(res);

  const numbers = await getDashboardNumbers(userId);
  res.json(numbers);
}

// GET /dashboard/responses?period=month|quarter|all
export async function showResponses(req: Request, res: Response) {
  const userId = currentUserId(res);

  // Only these two values narrow it. Anything else means all time
  const periodParam = req.query.period;
  let period: Period = "all";
  if (periodParam === "month" || periodParam === "quarter") {
    period = periodParam;
  }

  const responses = await getResponses(period, userId);
  res.json(responses);
}

// GET /dashboard/summary: this person's last summary, if there is one. It never calls the AI
export async function showSummary(_req: Request, res: Response) {
  const userId = currentUserId(res);

  res.json(await getSavedSummary(userId));
}

// POST /dashboard/summary: writes this person's summary for the week
export async function createSummary(_req: Request, res: Response) {
  const userId = currentUserId(res);

  if (takeAiTurn(userId) === false) {
    return res.status(429).json({
      error: "That's a lot of summaries for one hour. Try again later.",
    });
  }

  const result = await writeSummary(userId);

  // null means the AI call failed
  if (result === null) {
    return res.status(502).json({
      error: "Couldn't write the summary. Try again in a minute",
    });
  }

  res.json(result);
}