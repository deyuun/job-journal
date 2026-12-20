import { sql } from "drizzle-orm";
import { database } from "../db/index.js";

export type Period = "month" | "quarter" | "all"

// The numbers for the insights page, in the shape the API sends them
export async function getDashboardNumbers() {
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
  `);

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

  return {
    funnel: funnel.rows, 
    currentStanding: currentStanding.rows, 
    topSkills: topSkills.rows, 
    stalledApplications: stalledApplications.rows,
    degrees: degrees.rows,
    yearsAsked: yearsAsked.rows,
    unreadPostings,
  };
}

// The Employer responses numbers, for applications filed in the period
export async function getResponses(period: Period) {
  // The oldest filing date to count. -infinity means no limit
  const since = sql`CASE ${period}::text
    WHEN 'month' THEN (NOW() AT TIME ZONE 'UTC') - INTERVAL '30 days'
    WHEN 'quarter' THEN (NOW() AT TIME ZONE 'UTC') - INTERVAL '90 days'
    ELSE '-infinity'::timestamp
  END`;

  // "latest" holds each application's most recent stage that isn't ghosted
  // An application has responded when that stage is anything but applied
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
  
  return {
    repliesByPlatform: repliesByPlatform.rows,
    repliesByJobType: repliesByJobType.rows,
  }
}