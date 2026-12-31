import { apiFetch, BASE_URL, errorMessage } from "./client";

export type DashboardData = {
  funnel: { stage: string; count: number}[];
  currentStanding: { current_stage: string; count: number }[];
  topSkills: { requirement: string; count: number}[];
  stalled: { id: number; company: string; role: string; current_stage: string; days_quiet: number}[];
  degrees: {degree: string; count: number}[];
  yearsAsked: {bucket: string; count: number}[];
  unreadPostings: number;
  // null until enough companies have responded
  responseTime: { typicalDays: number; longestDays: number } | null;
}

export async function getDashboard(): Promise<DashboardData> {
  const res = await apiFetch(`${BASE_URL}/dashboard`);
  if (!res.ok) {
    throw new Error("Failed to load dashboard");
  }

  const data = await res.json();
  return {
    funnel: data.funnel,
    currentStanding: data.currentStanding,
    topSkills: data.topSkills,
    stalled: data.stalledApplications,
    degrees: data.degrees,
    yearsAsked: data.yearsAsked,
    unreadPostings: data.unreadPostings,
    responseTime: data.responseTime ?? null,
  };
}

// Employer responses, for applications filed in a period
export type Period = "month" | "quarter" | "all";

export type ResponsesData = {
  repliesByPlatform: {platform: string; total: number; responded: number}[];
  repliesByJobType: {job_type: string; total: number; responded: number}[];
}

export async function getResponses(period: Period): Promise<ResponsesData> {
  const res = await apiFetch(`${BASE_URL}/dashboard/responses?period=${period}`);
  if (!res.ok) {
    throw new Error("Failed to load the response")
  }

  return res.json();
}

// The weekly summary
export type WeekFacts = {
  filed: {company: string; role: string; platform: string | null}[];
  stageChanges: {company: string; role: string; stage: string; date: string}[];
  notes: {company: string; date: string; text: string}[];
  quietCount: number,
  totalApplications: number;
}

export type WeeklySummary = {
  summary: string | null;
  writtenAt: string | null;
  facts: WeekFacts | null;
  cached: boolean;
};

export async function getSummary(): Promise<WeeklySummary> {
  const res = await apiFetch(`${BASE_URL}/dashboard/summary`);
  if (!res.ok) {
    throw new Error("Failed to load the summary");
  }
  return res.json();
}

export async function writeSummary(): Promise<WeeklySummary> {
  let res: Response;
  try {
    res = await apiFetch(`${BASE_URL}/dashboard/summary`, {
      method: "POST",
    });
  } catch {
    throw new Error("Couldn't reach the server. Try again in a minute.");
  }

  if (!res.ok) {
    const message = await errorMessage(res, "Couldn't write the summary. Try again in a minute.");
    throw new Error(message);
  }

  return res.json();
}