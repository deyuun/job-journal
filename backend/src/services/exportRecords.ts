import { asc, eq } from "drizzle-orm";
import { database } from "../db/index.js";
import { applications, jobRequirements, notes, stageEvents } from "../db/schema.js";
import { listApplications } from "./applications.js";

type DatedText = { date: Date; text: string };

// Everything this person has written, with each application's skills, stage
// history and notes. Each list is loaded once for all applications, so it
// stays at four queries no matter how many there are
export async function exportRecords(userId: string) {
  const all = await listApplications(userId);

  const skillRows = await database
    .select({ applicationId: jobRequirements.applicationId, name: jobRequirements.requirement })
    .from(jobRequirements)
    .innerJoin(applications, eq(applications.id, jobRequirements.applicationId))
    .where(eq(applications.userId, userId))
    .orderBy(asc(jobRequirements.id));

  const stageRows = await database
    .select({ applicationId: stageEvents.applicationId, date: stageEvents.occurredAt, text: stageEvents.stage })
    .from(stageEvents)
    .innerJoin(applications, eq(applications.id, stageEvents.applicationId))
    .where(eq(applications.userId, userId))
    .orderBy(asc(stageEvents.occurredAt), asc(stageEvents.id));

  const noteRows = await database
    .select({ applicationId: notes.applicationId, date: notes.createdAt, text: notes.body })
    .from(notes)
    .innerJoin(applications, eq(applications.id, notes.applicationId))
    .where(eq(applications.userId, userId))
    .orderBy(asc(notes.createdAt), asc(notes.id));

  // Sorts the rows into one list per application
  const skillsById = new Map<number, string[]>();
  for (const row of skillRows) {
    const list = skillsById.get(row.applicationId) ?? [];
    list.push(row.name);
    skillsById.set(row.applicationId, list);
  }

  const stagesById = groupById(stageRows);
  const notesById = groupById(noteRows);

  return all.map((application) => ({
    company: application.company,
    role: application.role,
    currentStage: application.currentStage,
    dateApplied: application.dateApplied,
    platform: application.platform,
    jobType: application.jobType,
    jobUrl: application.jobUrl,
    degree: application.degree,
    minYears: application.minYears,
    skills: skillsById.get(application.id) ?? [],
    stages: stagesById.get(application.id) ?? [],
    notes: notesById.get(application.id) ?? [],
    jobDescription: application.jobDescription,
  }));
}

function groupById(rows: (DatedText & { applicationId: number })[]): Map<number, DatedText[]> {
  const byId = new Map<number, DatedText[]>();
  for (const row of rows) {
    const list = byId.get(row.applicationId) ?? [];
    list.push({ date: row.date, text: row.text });
    byId.set(row.applicationId, list);
  }
  return byId;
}