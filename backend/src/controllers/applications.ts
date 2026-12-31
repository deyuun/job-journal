import type { Request, Response } from "express";
import z from "zod";
import {
  countApplications,
  createApplication,
  deleteApplication,
  importApplications,
  listApplications,
  MAX_APPLICATIONS,
  rereadApplication,
  setDate,
  setDetails,
  setStage,
} from "../services/applications.js";
import {
  createApplicationSchema,
  importSchema,
  updateDateSchema,
  updateDetailsSchema,
  updateStageSchema,
} from "../validators/schemas.js";
import { currentUserId } from "../middleware/requireUser.js";
import { takeAiTurn } from "../services/aiLimit.js";
import { takeImport, takeNewApplication } from "../services/writeLimits.js";
import { exportRecords } from "../services/exportRecords.js";

// POST /applications
export async function handleCreate(req: Request, res: Response) {
  const userId = currentUserId(res);

  const parsed = createApplicationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: z.flattenError(parsed.error) });
  }

  const { company, role, jobDescription, platform } = parsed.data;

  // "" and "not given" both mean nothing was entered, saved as null
  let jobUrl: string | null = null;
  if (parsed.data.jobUrl) {
    jobUrl = parsed.data.jobUrl;
  }

  let jobType: string | null = null;
  if (parsed.data.jobType) {
    jobType = parsed.data.jobType;
  }

  if (takeNewApplication(userId) === false) {
    return res.status(429).json({
      error: "That's a lot of new entries for one hour. Try again later.",
    });
  }

  const total = await countApplications(userId);
  if (total >= MAX_APPLICATIONS) {
    return res.status(403).json({
      error: "This account has reached its limit of 5,000 applications.",
    });
  }

  // Over the AI limit still saves the entry, just without the AI reading
  const readWithAi = takeAiTurn(userId);

  const newApp = await createApplication(
    { company, role, jobDescription, platform, jobUrl, jobType },
    userId,
    readWithAi
  );

  if (newApp === null) {
    return res.status(500).json({ 
      error: "Failed to create application" 
    });
  }

  res.status(201).json(newApp);
}

// GET /applications
export async function handleList(_req: Request, res: Response) {
  const userId = currentUserId(res);

  const all = await listApplications(userId);
  res.json(all);
}

// GET /applications/export
export async function handleExport(_req: Request, res: Response) {
  const userId = currentUserId(res);

  const records = await exportRecords(userId);
  res.json(records);
}

/// PATCH /applications/:id/stage
export async function handleStage(req: Request, res: Response) {
  const userId = currentUserId(res);

  const parsed = updateStageSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: z.flattenError(parsed.error) });
  }

  const id = Number(req.params.id);
  const { stage } = parsed.data;

  const found = await setStage(id, stage, userId);
  if (!found) {
    return res.status(404).json({ 
      error: "Application not found" 
    });
  }

  res.json({ id, stage });
}

// PATCH /applications/:id/date
export async function handleDate(req: Request, res: Response) {
  const userId = currentUserId(res);

  const parsed = updateDateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ 
      error: z.flattenError(parsed.error) 
    });
  }

  const id = Number(req.params.id);

  // Noon UTC instead of midnight, so the calendar day doesn't slip to the
  // day before or after when it's shown in a different time zone
  const newDate = new Date(`${parsed.data.dateApplied}T12:00:00Z`);

  // The format check lets "2026-13-45" through, but that isn't a real date
  const year = newDate.getUTCFullYear();
  if (Number.isNaN(newDate.getTime()) || year < 2000 || year > 2100) {
    return res.status(400).json({ 
      error: "That isn't a real date" 
    });
  }

  const found = await setDate(id, newDate, userId);
  if (!found) {
    return res.status(404).json({ 
      error: "Application not found" 
    });
  }

  res.json({ id, dateApplied: newDate });
}

// PATCH /applications/:id/details
export async function handleDetails(req: Request, res: Response) {
  const userId = currentUserId(res);

  const parsed = updateDetailsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ 
      error: z.flattenError(parsed.error) 
    });
  }

  const id = Number(req.params.id);
  const { platform } = parsed.data;

  // An empty string means it was cleared
  let jobUrl: string | null = null;
  if (parsed.data.jobUrl !== "") {
    jobUrl = parsed.data.jobUrl;
  }

  let jobType: string | null = null;
  if (parsed.data.jobType !== "") {
    jobType = parsed.data.jobType;
  }

  const found = await setDetails(id, platform, jobUrl, jobType, userId);
  if (!found) {
    return res.status(404).json({ 
      error: "Application not found" 
    });
  }

  res.json({ 
    id, 
    platform, 
    jobUrl, 
    jobType }
  );
}

// DELETE /applications/:id
export async function handleDelete(req: Request, res: Response) {
  const userId = currentUserId(res);
  const id = Number(req.params.id);

  const found = await deleteApplication(id, userId);
  if (!found) {
    return res.status(404).json({ 
      error: "Application not found" 
    });
  }

  res.status(204).send();
}

// POST /applications/:id/reread
export async function handleReread(req: Request, res: Response) {
  const userId = currentUserId(res);
  const id = Number(req.params.id);

  if (takeAiTurn(userId) === false) {
    return res.status(429).json({
      error: "That's a lot of readings for one hour. Try again later.",
    });
  }

  const result = await rereadApplication(id, userId);

  if (result.status === "not-found") {
    return res.status(404).json({ 
      error: "Application not found" 
    });
  }

  if (result.status === "failed") {
    return res.status(502).json({ 
      error: "Couldn't read the posting. Try again in a minute." 
    });
  }

  res.json({ 
    degree: result.degree, 
    minYears: result.minYears 
  });
}

export async function importApplicationsController(req: Request, res: Response) {
  const parsed = importSchema.safeParse(req.body);
  const userId = currentUserId(res);

  if (parsed.success === false) {
    res.status(400).json({ 
      error: "Those entries could not be imported." 
    });
    return;
  }

  if (takeImport(userId) === false) {
    res.status(429).json({
      error: "Too many imports. Try again later.",
    });
    return;
  }

  const total = await countApplications(userId);
  if (total + parsed.data.entries.length > MAX_APPLICATIONS) {
    res.status(403).json({
      error: "This account has reached its limit of 5,000 applications.",
    });
    return;
  }

  const count = await importApplications(parsed.data.entries, userId);
  res.status(201).json({ 
    imported: count 
  });
}