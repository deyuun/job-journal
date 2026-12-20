import type { Request, Response } from "express";
import { getDashboardNumbers, getResponses, type Period } from "../services/dashboard.js";
import { getSavedSummary, writeSummary } from "../services/summary.js";

// GET /dashboard
export async function showDashboard(_req: Request, res: Response) {
  const numbers = await getDashboardNumbers();
  res.json(numbers);
}

// GET /dashboard/responses?period=month|quarter|all
export async function showResponses(req: Request, res: Response) {
  // Only these two values narrow it. Anything else means all time.
  const periodParam = req.query.period;
  let period: Period = "all";
  if (periodParam === "month" || periodParam === "quarter") {
    period = periodParam;
  }

  const responses = await getResponses(period);
  res.json(responses);
}

// GET /dashboard/summary: the last summary, if there is one. It never calls the AI.
export function showSummary(_req: Request, res: Response) {
  res.json(getSavedSummary());
}

// POST /dashboard/summary: writes this week's summary
export async function createSummary(_req: Request, res: Response) {
  const result = await writeSummary();

  // null means the AI call failed
  if (result === null) {
    return res.status(502).json({
      error: "Couldn't write the summary. Try again in a minute",
    });
  }

  res.json(result);
}