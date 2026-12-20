import { Router } from "express";
import { createApplicationSchema, noteSchema, updateDateSchema, updateDetailsSchema, updateStageSchema } from "../validators/schemas.js";
import { applications, jobRequirements, notes, stageEvents } from "../db/schema.js";
import { database } from "../db/index.js";
import { desc, eq, and, asc } from "drizzle-orm";
import z from "zod";
import { extractPosting, type ExtractedPosting } from "../services/llmExtract.js";
import { handleCreate, handleDate, handleDelete, handleDetails, handleList, handleReread, handleStage } from "../controllers/applications.js";


export const router = Router();


router.post("/", handleCreate);
router.get("/", handleList);
router.patch("/:id/stage", handleStage);
router.patch("/:id/date", handleDate);
router.patch("/:id/details", handleDetails);
router.post("/:id/reread", handleReread);
router.delete("/:id", handleDelete);