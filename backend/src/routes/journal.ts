import { Router } from "express";
import {
  handleAddNote,
  handleDeleteNote,
  handleDeleteStageEvent,
  handleEditNote,
  handleTimeline,
} from "../controllers/journal.js";

export const router = Router();

router.get("/:id/timeline", handleTimeline);
router.post("/:id/notes", handleAddNote);
router.patch("/:id/notes/:noteId", handleEditNote);
router.delete("/:id/notes/:noteId", handleDeleteNote);
router.delete("/:id/stage-events/:eventId", handleDeleteStageEvent);