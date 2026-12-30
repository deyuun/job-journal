import { eq, inArray } from "drizzle-orm";
import { database } from "../db/index.js";
import { applications, jobRequirements, notes, stageEvents } from "../db/schema.js";
import { forgetSummary } from "./summary.js";

// Removes every application this person filed, and everything that belongs to
// them. The children go first, because the database won't delete a row that
// other rows still use. All of it happens together or not at all
export async function deleteAccountData(userId: string): Promise<void> {
  await database.transaction(async (transaction) => {
    const mine = await transaction
      .select({ id: applications.id })
      .from(applications)
      .where(eq(applications.userId, userId));

    const ids = mine.map((row) => row.id);

    if (ids.length > 0) {
      await transaction.delete(stageEvents).where(inArray(stageEvents.applicationId, ids));
      await transaction.delete(jobRequirements).where(inArray(jobRequirements.applicationId, ids));
      await transaction.delete(notes).where(inArray(notes.applicationId, ids));
    }

    await transaction.delete(applications).where(eq(applications.userId, userId));
  });

  // Only once everything is really gone
  await forgetSummary(userId);
}