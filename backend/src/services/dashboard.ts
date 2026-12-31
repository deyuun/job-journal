import { sql } from "drizzle-orm";
import { database } from "../db/index.js";
import { countSkills } from "./skillNames.js";

export type Period = "month" | "quarter" | "all";
// Fewer responses than this say too little about how long they usually take
const MIN_RESPONSES = 5;

// The numbers for one person's insights page. Every query is filtered by
// user_id, so nobody sees anyone else's data.
export async function getDashboardNumbers(userId: string) {
  // how many of this person's applications EVER reached each stage
  const funnel = await database.execute(sql`
    SELECT e.stage, COUNT(DISTINCT e.application_id) AS count
    FROM stage_events e
    JOIN applications a ON a.id = e.application_id
    WHERE a.user_id = ${userId}
    GROUP BY e.stage
  `);

  // Counted in skillNames.ts and not here, because the database would see
  // "JS" and "JavaScript" as two different skills
  const skillRows = await database.execute(sql`
    SELECT r.application_id, r.requirements AS requirement
    FROM job_requirements r
    JOIN applications a ON a.id = r.application_id
    WHERE a.user_id = ${userId}
    ORDER BY r.id
  `);
  const topSkills = countSkills(skillRows.rows).slice(0, 10);

  // how many applications are sitting at each stage RIGHT NOW
  const currentStanding = await database.execute(sql`
    SELECT current_stage, COUNT(*) AS count
    FROM applications
    WHERE user_id = ${userId}
    GROUP BY current_stage
  `);

  // The inner query only looks at this person's stage changes, so one
  // person's page never reads through everyone's history
  const stalledApplications = await database.execute(sql`
    SELECT a.id, a.company, a.role, a.current_stage,
      EXTRACT(DAY FROM (NOW() AT TIME ZONE 'UTC') - latest.last_change) AS days_quiet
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
    ORDER BY latest.last_change ASC
  `);

  const degrees = await database.execute(sql`
    SELECT degree, COUNT(*) AS count
    FROM applications
    WHERE user_id = ${userId}
    AND degree IS NOT NULL
    GROUP BY degree
  `);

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
    WHERE user_id = ${userId}
    AND degree IS NOT NULL
    GROUP BY bucket
  `);

  // How many of this person's applications haven't been read yet
  const unread = await database.execute(sql`
    SELECT COUNT(*) AS count
    FROM applications
    WHERE user_id = ${userId}
    AND degree IS NULL
  `);
  
  // Days from the date applied to the first change after it. Ghosted is left
  // out, because it means nobody responded. PERCENTILE_CONT(0.5) is the middle
  // value, so one very slow company doesn't change it much
  const responseRows = await database.execute(sql`
    SELECT COUNT(*) AS count,
      PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY waits.days) AS typical,
      MAX(waits.days) AS longest
    FROM (
      SELECT GREATEST(MIN(e.occurred_at)::date - a.date_applied::date, 0) AS days
      FROM applications a
      JOIN stage_events e ON e.application_id = a.id
      WHERE a.user_id = ${userId}
      AND e.stage NOT IN ('applied', 'ghosted')
      GROUP BY a.id
    ) waits
  `);

  let responseTime: { typicalDays: number; longestDays: number } | null = null;
  const responseRow = responseRows.rows[0];
  if (responseRow && Number(responseRow.count) >= MIN_RESPONSES) {
    responseTime = {
      typicalDays: Math.round(Number(responseRow.typical)),
      longestDays: Number(responseRow.longest),
    };
  }

  let unreadPostings = 0;
  const unreadRow = unread.rows[0];
  if (unreadRow) {
    unreadPostings = Number(unreadRow.count);
  }

  return {
    funnel: funnel.rows,
    currentStanding: currentStanding.rows,
    topSkills,
    stalledApplications: stalledApplications.rows,
    degrees: degrees.rows,
    yearsAsked: yearsAsked.rows,
    unreadPostings,
    responseTime,
  };
}

// The Employer responses numbers, for this person's applications filed in the period
export async function getResponses(period: Period, userId: string) {
  // The oldest filing date to count. -infinity means no limit
  const since = sql`CASE ${period}::text
    WHEN 'month' THEN (NOW() AT TIME ZONE 'UTC') - INTERVAL '30 days'
    WHEN 'quarter' THEN (NOW() AT TIME ZONE 'UTC') - INTERVAL '90 days'
    ELSE '-infinity'::timestamp
  END`;

  // "latest" holds each of this person's applications' most recent stage that
  // isn't ghosted. An application has responded when that stage is anything
  // but applied
  const repliesByPlatform = await database.execute(sql`
    WITH latest AS (
      SELECT DISTINCT ON (e.application_id) e.application_id, e.stage
      FROM stage_events e
      JOIN applications a2 ON a2.id = e.application_id
      WHERE e.stage <> 'ghosted'
      AND a2.user_id = ${userId}
      ORDER BY e.application_id, e.occurred_at DESC, e.id DESC
    )
    SELECT a.platform,
      COUNT(*) AS total,
      COUNT(*) FILTER (WHERE l.stage <> 'applied') AS responded
    FROM applications a
    LEFT JOIN latest l ON l.application_id = a.id
    WHERE a.user_id = ${userId}
    AND a.platform IS NOT NULL
    AND a.date_applied >= ${since}
    GROUP BY a.platform
    ORDER BY total DESC, a.platform ASC
  `);

  const repliesByJobType = await database.execute(sql`
    WITH latest AS (
      SELECT DISTINCT ON (e.application_id) e.application_id, e.stage
      FROM stage_events e
      JOIN applications a2 ON a2.id = e.application_id
      WHERE e.stage <> 'ghosted'
      AND a2.user_id = ${userId}
      ORDER BY e.application_id, e.occurred_at DESC, e.id DESC
    )
    SELECT a.job_type,
      COUNT(*) AS total,
      COUNT(*) FILTER (WHERE l.stage <> 'applied') AS responded
    FROM applications a
    LEFT JOIN latest l ON l.application_id = a.id
    WHERE a.user_id = ${userId}
    AND a.job_type IS NOT NULL
    AND a.date_applied >= ${since}
    GROUP BY a.job_type
    ORDER BY total DESC, a.job_type ASC
  `);

  return {
    repliesByPlatform: repliesByPlatform.rows,
    repliesByJobType: repliesByJobType.rows,
  };
}