import { Router } from "express";
import { database } from "../db/index.js";
import { sql } from "drizzle-orm";
import { writeWeeklySummary, type WeekFacts } from "../services/llmExtract.js";


export const router = Router();

// The last summary, kept in memory so pressing the button again with nothing
// new doesn't spend the free tier. It's cleared when the server restarts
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

router.get("/", async(_req, res) => {
  // how many applications EVER reached each stage, in the process, overall.
  const funnel = await database.execute(sql`
    SELECT stage, COUNT(DISTINCT application_id) AS count
    FROM stage_events
    GROUP BY stage
    `);

  const topSkills = await database.execute(sql`
    SELECT requirements AS requirement, COUNT(*) AS count
    FROM job_requirements
    GROUP BY requirements
    ORDER BY count DESC
    LIMIT 10
    `)

  // how many applications are sitting at each stage RIGHT NOW.
  const currentStanding = await database.execute(sql`
    SELECT current_stage, COUNT(*) AS count
    FROM applications
    GROUP BY current_stage
  `);

  const stalledApplications = await database.execute(sql`
    SELECT a.id, a.company, a.role, a.current_stage,
      EXTRACT(DAY FROM (NOW() AT TIME ZONE 'UTC') - latest.last_change) AS days_quiet
    FROM applications a
    JOIN (
      SELECT application_id, MAX(occurred_at) AS last_change
      FROM stage_events
      GROUP BY application_id
    ) latest ON latest.application_id = a.id
    WHERE latest.last_change < (NOW() AT TIME ZONE 'UTC') - INTERVAL '30 days'
    AND a.current_stage NOT IN ('rejected', 'offer', 'ghosted')
    ORDER BY latest.last_change ASC
  `)

  // How many applications on each platform have responded.
  // "latest" holds each application's most recent stage that isn't ghosted.
  // An application has responded when that stage is anything but applied.
  const repliesByPlatform = await database.execute(sql`
    WITH latest AS (
      SELECT DISTINCT ON (application_id) application_id, stage
      FROM stage_events
      WHERE stage <> 'ghosted'
      ORDER BY application_id, occurred_at DESC, id DESC
    )
    SELECT a.platform,
      COUNT(*) AS total,
      COUNT(*) FILTER (WHERE l.stage <> 'applied') AS responded
    FROM applications a
    LEFT JOIN latest l ON l.application_id = a.id
    WHERE a.platform IS NOT NULL
    GROUP BY a.platform
    ORDER BY total DESC, a.platform ASC
    `)

  // The same count, grouped by job type
  const repliesByJobType = await database.execute(sql`
    WITH latest AS (
      SELECT DISTINCT ON (application_id) application_id, stage
      FROM stage_events
      WHERE stage <> 'ghosted'
      ORDER BY application_id, occurred_at DESC, id DESC
    )
    SELECT a.job_type,
      COUNT(*) AS total,
      COUNT(*) FILTER (WHERE l.stage <> 'applied') AS responded
    FROM applications a
    LEFT JOIN latest l ON l.application_id = a.id
    WHERE a.job_type IS NOT NULL
    GROUP BY a.job_type
    ORDER BY total DESC, a.job_type ASC
  `)

  const degrees = await database.execute(sql`
    SELECT degree, COUNT(*) AS count
    FROM applications
    WHERE degree IS NOT NULL
    GROUP BY degree
  `)

   // How many years of experience postings ask for, in four groups
  const yearsAsked = await database.execute(sql`
    SELECT
      CASE
        WHEN min_years IS NULL THEN 'not stated'
        WHEN min_years <= 1 THEN '0-1 years'
        WHEN min_years = 2 THEN '2 years'
        ELSE '3+ years'
      END AS bucket,
      COUNT(*) AS count
    FROM applications
    WHERE degree IS NOT NULL
    GROUP BY bucket
  `)

  // How many applications haven't been read yet
  const unread = await database.execute(sql`
    SELECT COUNT(*) AS count
    FROM applications
    WHERE degree IS NULL
  `)

  let unreadPostings = 0;
  const unreadRow = unread.rows[0];
  if (unreadRow) {
    unreadPostings = Number(unreadRow.count);
  }

  res.json({
    funnel: funnel.rows, 
    currentStanding: currentStanding.rows, 
    topSkills: topSkills.rows, 
    stalledApplications: stalledApplications.rows,
    repliesByPlatform: repliesByPlatform.rows,
    repliesByJobType: repliesByJobType.rows,
    degrees: degrees.rows,
    yearsAsked: yearsAsked.rows,
    unreadPostings,
  })
})

/**
 * GET /dashboard/summary - The last summary, if there is one. It never calls the AI.
*/
router.get("/summary", (_req, res) => {
  const saved = cachedSummary;

  if (saved === null) {
    return res.json({
      summary: null,
      writtenAt: null,
      facts: null,
      cached: false
    })
  }

  res.json({ summary: saved.text, writtenAt: saved.writtenAt, facts: saved.facts, cached: true })
})

/**
 * POST /dashboard/summary
 * Writes this week's summary. If nothing has changed since the last one,
 * it returns that one instead of calling the AI again.
 */

router.post("/summary", async (_req, res) => {
  const facts = await collectWeekFacts();
  const factsKey = JSON.stringify(facts);

  // Nothing happened, so there's nothing to write about and no need for the AI
  if (facts.filed.length === 0 && facts.stageChanges.length === 0 && facts.notes.length === 0) {
    return res.json({
      summary: "A quiet week: I filed nothing, nothing moved, and I wrote no notes.",
      writtenAt: new Date().toISOString(),
      facts,
      cached: false,
    });
  }

  const saved = cachedSummary;
  if (saved !== null && saved.factsKey === factsKey) {
    return res.json({ summary: saved.text, writtenAt: saved.writtenAt, facts: saved.facts, cached: true });
  }

  let text: string;
  try {
    text = await writeWeeklySummary(facts);
  } catch (error) {
    console.error("Writing the weekly summary failed:", error);
    return res.status(502).json({
      error: "Couldn't write the summary. Try again in a minute"
    })
  }

  const writtenAt = new Date().toISOString();
  cachedSummary = { factsKey, text, writtenAt, facts};

  res.json({ summary: text, writtenAt, facts, cached: false})
})

/**
 * GET /dashboard/responses?period=month|quarter|all - The Employer responses numbers, for applications filed in the period.
*/
router.get("/responses", async (req, res) => {
  // Only these two values narrow it. Anything else means all time.
  const periodParam = req.query.period;
  let period = "all";
  if (periodParam === "month" || periodParam === "quarter") {
    period = periodParam;
  }

  // The oldest filing date to count. -infinity means no limit
  const since = sql`CASE ${period}::text
    WHEN 'month' THEN (NOW() AT TIME ZONE 'UTC') - INTERVAL '30 days'
    WHEN 'quarter' THEN (NOW() AT TIME ZONE 'UTC') - INTERVAL '90 days'
    ELSE '-infinity'::timestamp
  END`

  const repliesByPlatform = await database.execute(sql`
    WITH latest AS (
      SELECT DISTINCT ON (application_id) application_id, stage
      FROM stage_events
      WHERE stage <> 'ghosted'
      ORDER BY application_id, occurred_at DESC, id DESC
    )
    SELECT a.platform,
      COUNT(*) AS total,
      COUNT(*) FILTER (WHERE l.stage <> 'applied') AS responded
    FROM applications a
    LEFT JOIN latest l ON l.application_id = a.id
    WHERE a.platform IS NOT NULL
    AND a.date_applied >= ${since}
    GROUP BY a.platform
    ORDER BY total DESC, a.platform ASC
  `)

  const repliesByJobType = await database.execute(sql`
    WITH latest AS (
      SELECT DISTINCT ON (application_id) application_id, stage
      FROM stage_events
      WHERE stage <> 'ghosted'
      ORDER BY application_id, occurred_at DESC, id DESC
    )
    SELECT a.job_type,
      COUNT(*) AS total,
      COUNT(*) FILTER (WHERE l.stage <> 'applied') AS responded
    FROM applications a
    LEFT JOIN latest l ON l.application_id = a.id
    WHERE a.job_type IS NOT NULL
    AND a.date_applied >= ${since}
    GROUP BY a.job_type
    ORDER BY total DESC, a.job_type ASC
  `)

  res.json({
    repliesByPlatform: repliesByPlatform.rows,
    repliesByJobType: repliesByJobType.rows,
  })
})