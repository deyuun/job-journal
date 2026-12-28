import { and, asc, eq } from "drizzle-orm";
import { database } from "../db/index.js";
import { applications, notes, stageEvents } from "../db/schema.js";
import { ownsApplication } from "./ownership.js";

// One entry in the logbook: a stage change or a note
export type TimelineItem = {
  kind: "stage" | "note";
  id: number;
  date: Date;
  // the stage name, or the note
  text: string;
};

// Stage changes and notes in one list, oldest first.
// Returns null when the application isn't this person's
export async function getTimeline(applicationId: number, userId: string): Promise<TimelineItem[] | null> {
  const owned = await ownsApplication(applicationId, userId);

  if (!owned) {
    return null;
  }

  const events = await database
    .select()
    .from(stageEvents)
    .where(eq(stageEvents.applicationId, applicationId));

  const noteRows = await database
    .select()
    .from(notes)
    .where(eq(notes.applicationId, applicationId));

  const items: TimelineItem[] = [];

  for (const event of events) {
    items.push({ kind: "stage", id: event.id, date: event.occurredAt, text: event.stage });
  }

  for (const note of noteRows) {
    items.push({ kind: "note", id: note.id, date: note.createdAt, text: note.body });
  }

  items.sort((a, b) => a.date.getTime() - b.date.getTime());

  return items;
}

// Adds a note. Returns null when the application isn't this person's.
export async function addNote(applicationId: number, userId: string, body: string) {
  const owned = await ownsApplication(applicationId, userId);

  if (!owned) {
    return null;
  }

  const [newNote] = await database
    .insert(notes)
    .values({ applicationId, body })
    .returning();

  if (!newNote) {
    return null;
  }

  return newNote;
}

// Changes a note. Returns false if there was no such note, or the application
// isn't this person's. The and() makes sure the note belongs to this application.
export async function updateNote(
  applicationId: number,
  noteId: number,
  userId: string,
  body: string,
): Promise<boolean> {
  const owned = await ownsApplication(applicationId, userId);

  if (!owned) {
    return false;
  }

  const updated = await database
    .update(notes)
    .set({ body })
    .where(and(eq(notes.id, noteId), eq(notes.applicationId, applicationId)))
    .returning();

  return updated.length > 0;
}

// Deletes a note. Returns false if there was no such note, or the application
// isn't this person's.
export async function deleteNote(applicationId: number, noteId: number, userId: string): Promise<boolean> {
  const owned = await ownsApplication(applicationId, userId);

  if (!owned) {
    return false;
  }

  const deleted = await database
    .delete(notes)
    .where(and(eq(notes.id, noteId), eq(notes.applicationId, applicationId)))
    .returning();

  return deleted.length > 0;
}

// What removing a stage entry can end with. The controller turns each one
// into the right status code
export type StageDeleteResult =
  | { status: "not-found" }
  | { status: "first-entry" }
  | { status: "empty" }
  | { status: "done"; currentStage: string };

// Removes one stage change from an application's history, for when you picked
// the wrong stage by mistake. The current stage is set from the newest entry
// that is left, and the first entry can't be deleted
export async function deleteStageEvent(
  applicationId: number,
  eventId: number,
  userId: string,
): Promise<StageDeleteResult> {
  const owned = await ownsApplication(applicationId, userId);

  if (!owned) {
    return { status: "not-found" };
  }

  // All of this application's stage changes, oldest first
  const events = await database
    .select()
    .from(stageEvents)
    .where(eq(stageEvents.applicationId, applicationId))
    .orderBy(asc(stageEvents.occurredAt), asc(stageEvents.id));

  const target = events.find((event) => event.id === eventId);
  if (!target) {
    return { status: "not-found" };
  }

  // The first entry is where the application started, so it stays
  const first = events[0];
  if (first && first.id === eventId) {
    return { status: "first-entry" };
  }

  // What's left after the delete. The last one is the new current stage.
  const remaining = events.filter((event) => event.id !== eventId);
  const latest = remaining[remaining.length - 1];
  if (!latest) {
    return { status: "empty" };
  }

  // A transaction makes both changes succeed or fail together, so the
  // history and the current stage can't end up disagreeing
  await database.transaction(async (tx) => {
    await tx.delete(stageEvents).where(eq(stageEvents.id, eventId));
    await tx
      .update(applications)
      .set({ currentStage: latest.stage })
      .where(eq(applications.id, applicationId));
  });

  return { status: "done", currentStage: latest.stage };
}