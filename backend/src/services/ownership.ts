import { and, eq } from "drizzle-orm";
import { database } from "../db/index.js";
import { applications } from "../db/schema.js";

// Checks whether an application belongs to the user
// Returns false if it doesn't exist or belongs to someone else
export async function ownsApplication(applicationId: number, userId: string): Promise<boolean> {
  const [found] = await database
    .select({ id: applications.id })
    .from(applications)
    .where(and(eq(applications.id, applicationId), eq(applications.userId, userId)));

  if (found) {
    return true;
  }

  return false;
}