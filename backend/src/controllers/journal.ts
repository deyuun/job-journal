import type { Request, Response } from "express";
import z from "zod";
import { currentUserId } from "../middleware/requireUser.js";
import { addNote, deleteNote, deleteStageEvent, getTimeline, updateNote } from "../services/journal.js";
import { noteSchema } from "../validators/schemas.js";

// GET /applications/:id/timeline
export async function handleTimeline(req: Request, res: Response) {
  const userId = currentUserId(res);
  const id = Number(req.params.id);

  const items = await getTimeline(id, userId);

  if (items === null) {
    return res.status(404).json({ error: "Application not found" });
  }

  res.json(items);
}

// POST /applications/:id/notes
export async function handleAddNote(req: Request, res: Response) {
  const userId = currentUserId(res);

  const parsed = noteSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: z.flattenError(parsed.error) });
  }

  const id = Number(req.params.id);

  const newNote = await addNote(id, userId, parsed.data.body);

  if (newNote === null) {
    return res.status(404).json({ error: "Application not found" });
  }

  res.status(201).json(newNote);
}

// PATCH /applications/:id/notes/:noteId
export async function handleEditNote(req: Request, res: Response) {
  const userId = currentUserId(res);

  const parsed = noteSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: z.flattenError(parsed.error) });
  }

  const id = Number(req.params.id);
  const noteId = Number(req.params.noteId);

  const found = await updateNote(id, noteId, userId, parsed.data.body);

  if (!found) {
    return res.status(404).json({ error: "Note not found" });
  }

  res.json({ id: noteId, body: parsed.data.body });
}

// DELETE /applications/:id/notes/:noteId
export async function handleDeleteNote(req: Request, res: Response) {
  const userId = currentUserId(res);
  const id = Number(req.params.id);
  const noteId = Number(req.params.noteId);

  const found = await deleteNote(id, noteId, userId);

  if (!found) {
    return res.status(404).json({ error: "Note not found" });
  }

  res.status(204).send();
}

// DELETE /applications/:id/stage-events/:eventId
export async function handleDeleteStageEvent(req: Request, res: Response) {
  const userId = currentUserId(res);
  const id = Number(req.params.id);
  const eventId = Number(req.params.eventId);

  const result = await deleteStageEvent(id, eventId, userId);

  if (result.status === "not-found") {
    return res.status(404).json({ error: "Stage entry not found" });
  }

  if (result.status === "first-entry") {
    return res.status(400).json({ error: "The first entry can't be deleted" });
  }

  if (result.status === "empty") {
    return res.status(500).json({ error: "Nothing left in the history" });
  }

  res.json({ currentStage: result.currentStage });
}