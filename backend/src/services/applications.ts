import { and, count, desc, eq } from "drizzle-orm";
import { database } from "../db/index.js";
import { applications, jobRequirements, notes, stageEvents } from "../db/schema.js";
import { extractPosting, type ExtractedPosting } from "./llmExtract.js";
import { ownsApplication } from "./ownership.js";
import type { guestEntrySchema } from "../validators/schemas.js";
import type z from "zod";
import { forgetSummary } from "./summary.js";

export type NewApplication = {
  company: string;
  role: string;
  jobDescription: string;
  platform: string;
  jobUrl: string | null;
  jobType: string | null;
};

type ImportEntry = z.infer<typeof guestEntrySchema>;

// A backstop far above what anyone files by hand
export const MAX_APPLICATIONS = 5000;

export async function countApplications(userId: string): Promise<number> {
  const [row] = await database
    .select({ total: count() })
    .from(applications)
    .where(eq(applications.userId, userId));

  if (!row) {
    return 0;
  }

  return row.total;
}

export async function importApplications(entries: ImportEntry[], userId: string): Promise<number> {
  await database.transaction(async (transaction) => {
    for (const entry of entries) {
      const [created] = await transaction
        .insert(applications)
        .values({
          company: entry.company,
          role: entry.role,
          jobDescription: entry.jobDescription,
          dateApplied: new Date(entry.appliedDate),
          currentStage: entry.stage,
          platform: entry.platform,
          jobUrl: entry.jobUrl,
          jobType: entry.jobType,
          userId,
        })
        .returning({ id: applications.id });

      if (!created) {
        throw new Error("Could not save an imported application");
      }

      // Every application needs at least one logbook entry for the funnel math
      if (entry.stageEvents.length === 0) {
        await transaction.insert(stageEvents).values({
          applicationId: created.id,
          stage: entry.stage,
        });
      } else {
        for (const event of entry.stageEvents) {
          await transaction.insert(stageEvents).values({
            applicationId: created.id,
            stage: event.stage,
            occurredAt: new Date(event.date),
          });
        }
      }

      for (const note of entry.notes) {
        await transaction.insert(notes).values({
          applicationId: created.id,
          body: note.text,
          createdAt: new Date(note.createdAt),
        });
      }
    }
  });

  return entries.length;
}

// Saves an application for this person and logs its first stage. When
// readWithAi is true, the AI also reads the posting. Returns null if the
// application couldn't be saved
export async function createApplication(
  input: NewApplication,
  userId: string,
  readWithAi: boolean,
) {
  const [newApp] = await database
    .insert(applications)
    .values({
      company: input.company,
      role: input.role,
      jobDescription: input.jobDescription,
      platform: input.platform,
      jobUrl: input.jobUrl,
      jobType: input.jobType,
      userId,
      currentStage: "applied",
    })
    .returning();

  if (!newApp) {
    return null;
  }

  await database.insert(stageEvents).values({
    applicationId: newApp.id,
    stage: "applied",
  });

  // Over the AI limit the entry is saved, it just isn't read for now
  if (readWithAi === false) {
    return newApp;
  }

  // The AI reads the posting. It's wrapped in try/catch so a flaky free-tier
  // API failure doesn't stop the application itself from saving
  try {
    const posting = await extractPosting(input.jobDescription);

    if (posting.requirements.length > 0) {
      await database.insert(jobRequirements).values(
        posting.requirements.map((requirement) => ({
          applicationId: newApp.id,
          requirement,
          source: "ai",
        })),
      );
    }

    await database
      .update(applications)
      .set({ degree: posting.degree, minYears: posting.minYears })
      .where(eq(applications.id, newApp.id));
  } catch (error) {
    console.error("Extraction failed, application still saved:", error);
  }

  return newApp;
}

// This person's applications, newest first
export async function listApplications(userId: string) {
  return database
    .select()
    .from(applications)
    .where(eq(applications.userId, userId))
    .orderBy(desc(applications.dateApplied));
}

// Changes the current stage and adds a logbook entry, together or not at all.
// Returns false when the application isn't this person's
export async function setStage(id: number, stage: string, userId: string): Promise<boolean> {
  return database.transaction(async (transaction) => {
    const updated = await transaction
      .update(applications)
      .set({ currentStage: stage })
      .where(and(eq(applications.id, id), eq(applications.userId, userId)))
      .returning({ id: applications.id });

    if (updated.length === 0) {
      return false;
    }

    await transaction.insert(stageEvents).values({ applicationId: id, stage });
    return true;
  });
}

// Returns false when the application isn't this person's
export async function setDate(id: number, dateApplied: Date, userId: string): Promise<boolean> {
  const updated = await database
    .update(applications)
    .set({ dateApplied })
    .where(and(eq(applications.id, id), eq(applications.userId, userId)))
    .returning({ id: applications.id });

  return updated.length > 0;
}

// Returns false when the application isn't this person's
export async function setDetails(
  id: number,
  platform: string,
  jobUrl: string | null,
  jobType: string | null,
  userId: string,
): Promise<boolean> {
  const updated = await database
    .update(applications)
    .set({ platform, jobUrl, jobType })
    .where(and(eq(applications.id, id), eq(applications.userId, userId)))
    .returning({ id: applications.id });

  return updated.length > 0;
}

// Deletes an application and everything that points at it. The children go
// first, because the database won't delete a row that other rows still use. Returns false when it isn't this person's
export async function deleteApplication(id: number, userId: string): Promise<boolean> {
  const owned = await ownsApplication(id, userId);

  if (!owned) {
    return false;
  }

  await database.transaction(async (transaction) => {
    await transaction.delete(stageEvents).where(eq(stageEvents.applicationId, id));
    await transaction.delete(jobRequirements).where(eq(jobRequirements.applicationId, id));
    await transaction.delete(notes).where(eq(notes.applicationId, id));
    await transaction
      .delete(applications)
      .where(and(eq(applications.id, id), eq(applications.userId, userId)));
  });

  // The weekly summary may mention this entry or its notes, so it goes too
  await forgetSummary(userId);

  return true;
}

// What reading a posting again can end with. The controller turns each
// one into the right status code
export type RereadResult =
  | { status: "not-found" }
  | { status: "failed" }
  | { status: "done"; degree: string | null; minYears: number | null };

// Reads a saved posting again, to fill in the degree and years. It only
// adds skills when the application has none.
export async function rereadApplication(id: number, userId: string): Promise<RereadResult> {
  const [existing] = await database
    .select()
    .from(applications)
    .where(and(eq(applications.id, id), eq(applications.userId, userId)));

  if (!existing) {
    return { status: "not-found" };
  }

  let posting: ExtractedPosting;
  try {
    posting = await extractPosting(existing.jobDescription);
  } catch (error) {
    console.error("Reading the posting again failed:", error);
    return { 
      status: "failed" 
    };
  }

  await database
    .update(applications)
    .set({ degree: posting.degree, minYears: posting.minYears })
    .where(eq(applications.id, id));

  // Older applications already have skills, so only add them when there are none
  const oldSkills = await database
    .select()
    .from(jobRequirements)
    .where(eq(jobRequirements.applicationId, id));

  if (oldSkills.length === 0 && posting.requirements.length > 0) {
    await database.insert(jobRequirements).values(
      posting.requirements.map((requirement) => ({
        applicationId: id,
        requirement,
        source: "ai",
      })),
    );
  }

  return { status: "done", degree: posting.degree, minYears: posting.minYears };
}