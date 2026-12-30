import { eq, sql } from "drizzle-orm";
import { writeWeeklySummary, type WeekFacts } from "./llmExtract.js";
import { database } from "../db/index.js";
import { weeklySummaries } from "../db/schema.js";

export type SummaryResult = {
  summary: string | null;
  writtenAt: string | null;
  facts: WeekFacts | null;
  cached: boolean;
};

async function findSummary(userId: string) {
  const rows = await database
    .select()
    .from(weeklySummaries)
    .where(eq(weeklySummaries.userId, userId));

  return rows[0];
}

// Adds this person's summary, or replaces the one they had
async function saveSummary(userId: string, facts: string, summary: string, writtenAt: Date) {
  await database
    .insert(weeklySummaries)
    .values({ userId, facts, summary, writtenAt })
    .onConflictDoUpdate({
      target: weeklySummaries.userId,
      set: { facts, summary, writtenAt },
    });
}

// Forgets this person's saved summary, for when something in it was deleted
export async function forgetSummary(userId: string) {
  await database.delete(weeklySummaries).where(eq(weeklySummaries.userId, userId));
}

// Counts what happened in the last 7 days to this person's applications
// The AI never sees anything else
async function collectWeekFacts(userId: string): Promise<WeekFacts> {
  const filedRows = await database.execute(sql`
    SELECT company, role, platform, COUNT(*) OVER () AS total
    FROM applications
    WHERE user_id = ${userId}
    AND date_applied >= (NOW() AT TIME ZONE 'UTC') - INTERVAL '7 days'
    ORDER BY date_applied DESC
    LIMIT 15
  `);

  // Stage changes after the first one, so filing isn't counted twice
  const changeRows = await database.execute(sql`
    SELECT a.company, a.role, e.stage, to_char(e.occurred_at, 'Mon FMDD') AS day
    FROM stage_events e
    JOIN applications a ON a.id = e.application_id
    WHERE a.user_id = ${userId}
    AND e.occurred_at >= (NOW() AT TIME ZONE 'UTC') - INTERVAL '7 days'
    AND e.stage <> 'applied'
    ORDER BY e.occurred_at ASC
    LIMIT 20
  `);

  const noteRows = await database.execute(sql`
    SELECT a.company, n.body, to_char(n.created_at, 'Mon FMDD') AS day
    FROM notes n
    JOIN applications a ON a.id = n.application_id
    WHERE a.user_id = ${userId}
    AND n.created_at >= (NOW() AT TIME ZONE 'UTC') - INTERVAL '7 days'
    ORDER BY n.created_at ASC
    LIMIT 15
  `);

  const quietRows = await database.execute(sql`
    SELECT COUNT(*) AS count
    FROM applications a
    JOIN (
      SELECT e.application_id, MAX(e.occurred_at) AS last_change
      FROM stage_events e
      JOIN applications a2 ON a2.id = e.application_id
      WHERE a2.user_id = ${userId}
      GROUP BY e.application_id
    ) latest ON latest.application_id = a.id
    WHERE a.user_id = ${userId}
    AND latest.last_change < (NOW() AT TIME ZONE 'UTC') - INTERVAL '30 days'
    AND a.current_stage NOT IN ('rejected', 'offer', 'ghosted')
  `);

  const totalRows = await database.execute(sql`
    SELECT COUNT(*) AS count
    FROM applications
    WHERE user_id = ${userId}
  `);

  const filed: WeekFacts["filed"] = [];
  for (const row of filedRows.rows) {
    let platform: string | null = null;
    if (row.platform) {
      platform = String(row.platform);
    }
    filed.push({ company: String(row.company), role: String(row.role), platform });
  }

  // How many there really are, since the list above stops at 15
  let filedCount = 0;
  const firstFiled = filedRows.rows[0];
  if (firstFiled) {
    filedCount = Number(firstFiled.total);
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

  return { 
    filed,
    filedCount, 
    stageChanges, 
    notes, 
    quietCount, 
    totalApplications 
  };
}


// This person's last summary, if there is one. It never calls the AI
export async function getSavedSummary(userId: string): Promise<SummaryResult> {
  const saved = await findSummary(userId);

  if (saved === undefined) {
    return { summary: null, writtenAt: null, facts: null, cached: false };
  }

  return {
    summary: saved.summary,
    writtenAt: saved.writtenAt.toISOString(),
    facts: JSON.parse(saved.facts) as WeekFacts,
    cached: true,
  };
}

// Writes this person's summary for the week. If nothing has changed since the
// last one, it returns that one instead of calling the AI again
// Returns null when the AI call fails, so the controller can say so
export async function writeSummary(userId: string): Promise<SummaryResult | null> {
  const facts = await collectWeekFacts(userId);
  const factsKey = JSON.stringify(facts);

  // Nothing happened, so there's nothing to write about and no need for the AI
  if (facts.filed.length === 0 && facts.stageChanges.length === 0 && facts.notes.length === 0) {
    return {
      summary: "A quiet week. I filed nothing, nothing moved, and I wrote no notes.",
      writtenAt: new Date().toISOString(),
      facts,
      cached: false,
    };
  }

  // The same facts as last time, so the same summary is still right
  const saved = await findSummary(userId);
  if (saved !== undefined && saved.facts === factsKey) {
    return {
      summary: saved.summary,
      writtenAt: saved.writtenAt.toISOString(),
      facts,
      cached: true,
    };
  }

  let text: string;
  try {
    text = await writeWeeklySummary(facts);
  } catch (error) {
    console.error("Writing the weekly summary failed:", error);
    return null;
  }

  const writtenAt = new Date();
  await saveSummary(userId, factsKey, text, writtenAt);

  return {
    summary: text,
    writtenAt: writtenAt.toISOString(),
    facts,
    cached: false,
  };
}