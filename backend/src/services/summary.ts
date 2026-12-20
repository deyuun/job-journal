import { sql } from "drizzle-orm";
import { writeWeeklySummary, type WeekFacts } from "./llmExtract.js";
import { database } from "../db/index.js";

export type SummaryResult = {
  summary: string | null;
  writtenAt: string | null;
  facts: WeekFacts | null;
  cached: boolean;
};

// The last summary, kept in memory so pressing the button again with nothing
// new doesn't spend the free tier. It's cleared when the server restarts
// It's one variable for the whole server, so it has to become per user
// before more than one person uses the app
let cachedSummary: {
  factsKey: string;
  text: string;
  writtenAt: string;
  facts: WeekFacts;
} | null = null;

// Counts what happened in the last 7 days. The AI never sees anything else.
async function collectWeekFacts(): Promise<WeekFacts> {
  const filedRows = await database.execute(sql`
    SELECT company, role, platform
    FROM applications
    WHERE date_applied >= (NOW() AT TIME ZONE 'UTC') - INTERVAL '7 days'
    ORDER BY date_applied DESC
    LIMIT 15
  `)

  // Stage changes after the first one, so filing isn't counted twice
  const changeRows = await database.execute(sql`
    SELECT a.company, a.role, e.stage, to_char(e.occurred_at, 'Mon FMDD') AS day
    FROM stage_events e
    JOIN applications a ON a.id = e.application_id
    WHERE e.occurred_at >= (NOW() AT TIME ZONE 'UTC') - INTERVAL '7 days'
    AND e.stage <> 'applied'
    ORDER BY e.occurred_at ASC
    LIMIT 20
  `)

  const noteRows = await database.execute(sql`
    SELECT a.company, n.body, to_char(n.created_at, 'Mon FMDD') AS day
    FROM notes n
    JOIN applications a ON a.id = n.application_id
    WHERE n.created_at >= (NOW() AT TIME ZONE 'UTC') - INTERVAL '7 days'
    ORDER BY n.created_at ASC
    LIMIT 15
  `)

  const quietRows = await database.execute(sql`
    SELECT COUNT(*) AS count
    FROM applications a
    JOIN (
      SELECT application_id, MAX(occurred_at) AS last_change
      FROM stage_events
      GROUP BY application_id
    ) latest ON latest.application_id = a.id
    WHERE latest.last_change < (NOW() AT TIME ZONE 'UTC') - INTERVAL '30 days'
    AND a.current_stage NOT IN ('rejected', 'offer', 'ghosted')
  `)

  const totalRows = await database.execute(sql`
    SELECT COUNT(*) AS count FROM applications
  `)

  const filed: WeekFacts["filed"] = [];
  for (const row of filedRows.rows) {
    let platform: string | null = null;
    if (row.platform) {
      platform = String(row.platform);
    }
    filed.push({ company: String(row.company), role: String(row.role), platform });
  }

  const stageChanges: WeekFacts["stageChanges"] = [];
  for (const row of changeRows.rows) {
    stageChanges.push({
      company: String(row.company),
      role: String(row.role),
      stage: String(row.stage),
      date: String(row.day),
    });
  }

  // Each note is cut to 300 characters so one long note can't use up the budget
  const notes: WeekFacts["notes"] = [];
  for (const row of noteRows.rows) {
    notes.push({
      company: String(row.company),
      date: String(row.day),
      text: String(row.body).slice(0, 300),
    });
  }

  let quietCount = 0;
  const quietRow = quietRows.rows[0];
  if (quietRow) {
    quietCount = Number(quietRow.count);
  }


  let totalApplications = 0;
  const totalRow = totalRows.rows[0];
  if (totalRow) {
    totalApplications = Number(totalRow.count);
  }

  return { filed, stageChanges, notes, quietCount, totalApplications };
}

// The last summary, if there is one. It never calls the AI
export function getSavedSummary(): SummaryResult {
  const saved = cachedSummary;

  if (saved === null) {
    return {
      summary: null,
      writtenAt: null,
      facts: null,
      cached: false
    }
  }

  return { summary: saved.text, writtenAt: saved.writtenAt, facts: saved.facts, cached: true }
}

// Writes this week's summary. If nothing has changed since the last one, it
// returns that one instead of calling the AI again.
// Returns null when the AI call fails, so the controller can say so
export async function writeSummary(): Promise<SummaryResult | null> {
  const facts = await collectWeekFacts();
  const factsKey = JSON.stringify(facts);

  // Nothing happened, so there's nothing to write about and no need for the AI
  if (facts.filed.length === 0 && facts.stageChanges.length === 0 && facts.notes.length === 0) {
    return {
      summary: "A quiet week: I filed nothing, nothing moved, and I wrote no notes.",
      writtenAt: new Date().toISOString(),
      facts,
      cached: false,
    }
  }

  const saved = cachedSummary;
  if (saved !== null && saved.factsKey === factsKey) {
    return { summary: saved.text, writtenAt: saved.writtenAt, facts: saved.facts, cached: true };
  }

  let text: string;
  try {
    text = await writeWeeklySummary(facts);
  } catch (error) {
    console.error("Writing the weekly summary failed:", error);
    return null
  }

  const writtenAt = new Date().toISOString();
  cachedSummary = { factsKey, text, writtenAt, facts };

  return { summary: text, writtenAt, facts, cached: false}
}