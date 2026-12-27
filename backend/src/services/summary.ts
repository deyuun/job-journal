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
type CachedSummary = {
  factsKey: string;
  text: string;
  writtenAt: string;
  facts: WeekFacts;
};


// The last summary of each person, kept in memory so pressing the button
// again with nothing new doesn't spend the free tier. The key is the user id,
// so one person never sees another's summary. It's cleared when the server restarts
const cachedSummaries = new Map<string, CachedSummary>();

// The most people kept. When it's full, the one who wrote longest ago is dropped
const MAX_CACHED = 500;

function saveSummary(userId: string, entry: CachedSummary) {
  // Adding a person again moves them to the end, so the first one in the map is the oldest
  cachedSummaries.delete(userId);
  cachedSummaries.set(userId, entry);

  if (cachedSummaries.size > MAX_CACHED) {
    const oldest = cachedSummaries.keys().next().value;
    if (oldest !== undefined) {
      cachedSummaries.delete(oldest);
    }
  }
}

// Forgets this person's saved summary, for when their account is deleted
export function forgetSummary(userId: string) {
  cachedSummaries.delete(userId);
}

// Counts what happened in the last 7 days to this person's applications
// The AI never sees anything else
async function collectWeekFacts(userId: string): Promise<WeekFacts> {
  const filedRows = await database.execute(sql`
    SELECT company, role, platform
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
    stageChanges, 
    notes, 
    quietCount, 
    totalApplications 
  };
}


// This person's last summary, if there is one. It never calls the AI
export function getSavedSummary(userId: string): SummaryResult {
  const saved = cachedSummaries.get(userId);

  if (saved === undefined) {
    return { 
      summary: null, 
      writtenAt: null, 
      facts: null, 
      cached: false 
    };
  }

  return { 
    summary: saved.text, 
    writtenAt: saved.writtenAt, 
    facts: saved.facts, 
    cached: true 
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
      summary: "A quiet week: I filed nothing, nothing moved, and I wrote no notes.",
      writtenAt: new Date().toISOString(),
      facts,
      cached: false,
    };
  }

  // The same facts as last time, so the same summary is still right
  const saved = cachedSummaries.get(userId);
  if (saved !== undefined && saved.factsKey === factsKey) {
    return { 
      summary: saved.text, 
      writtenAt: saved.writtenAt, 
      facts: saved.facts, 
      cached: true 
    };
  }

  let text: string;
  try {
    text = await writeWeeklySummary(facts);
  } catch (error) {
    console.error("Writing the weekly summary failed:", error);
    return null;
  }

  const writtenAt = new Date().toISOString();
  saveSummary(userId, { 
    factsKey, 
    text, writtenAt, 
    facts 
  });

  return { 
    summary: text, 
    writtenAt, facts, 
    cached: false 
  };
}