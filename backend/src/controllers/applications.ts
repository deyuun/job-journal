import type { Request, Response } from "express";
import z from "zod";
import {
  createApplication,
  deleteApplication,
  listApplications,
  rereadApplication,
  setDate,
  setDetails,
  setStage,
} from "../services/applications.js";
import {
  createApplicationSchema,
  updateDateSchema,
  updateDetailsSchema,
  updateStageSchema,
} from "../validators/schemas.js";

// POST /applications
export async function handleCreate(req: Request, res: Response) {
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

  const newApp = await createApplication({ company, role, jobDescription, platform, jobUrl, jobType });

  if (newApp === null) {
    return res.status(500).json({ error: "Failed to create application" });
  }

  res.status(201).json(newApp);
}

// GET /applications
export async function handleList(_req: Request, res: Response) {
  const all = await listApplications();
  res.json(all);
}

// PATCH /applications/:id/stage
export async function handleStage(req: Request, res: Response) {
  const parsed = updateStageSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: z.flattenError(parsed.error) });
  }

  const id = Number(req.params.id);
  const { stage } = parsed.data;

  await setStage(id, stage);

  res.json({ id, stage });
}

// PATCH /applications/:id/date
export async function handleDate(req: Request, res: Response) {
  const parsed = updateDateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: z.flattenError(parsed.error) });
  }

  const id = Number(req.params.id);

  // Noon UTC instead of midnight, so the calendar day doesn't slip to the
  // day before or after when it's shown in a different time zone
  const newDate = new Date(`${parsed.data.dateApplied}T12:00:00Z`);

  // The format check lets "2026-13-45" through, but that isn't a real date
  const year = newDate.getUTCFullYear();
  if (Number.isNaN(newDate.getTime()) || year < 2000 || year > 2100) {
    return res.status(400).json({ error: "That isn't a real date" });
  }

  await setDate(id, newDate);

  res.json({ id, dateApplied: newDate });
}

// PATCH /applications/:id/details
export async function handleDetails(req: Request, res: Response) {
  const parsed = updateDetailsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: z.flattenError(parsed.error) });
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

  await setDetails(id, platform, jobUrl, jobType);

  res.json({ id, platform, jobUrl, jobType });
}

// DELETE /applications/:id
export async function handleDelete(req: Request, res: Response) {
  const id = Number(req.params.id);

  await deleteApplication(id);

  res.status(204).send();
}

// POST /applications/:id/reread
export async function handleReread(req: Request, res: Response) {
  const id = Number(req.params.id);

  const result = await rereadApplication(id);

  if (result.status === "not-found") {
    return res.status(404)
      .json({ error: "Application not found" });
  }

  if (result.status === "failed") {
    return res.status(502)
      .json({ error: "Couldn't read the posting. Try again in a minute." });
  }

  res.json({ degree: result.degree, minYears: result.minYears });
}