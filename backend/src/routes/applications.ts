import { Router } from "express";
import { createApplicationSchema, noteSchema, updateDateSchema, updateDetailsSchema, updateStageSchema } from "../validators/schemas.js";
import { applications, jobRequirements, notes, stageEvents } from "../db/schema.js";
import { database } from "../db/index.js";
import { desc, eq, and, asc } from "drizzle-orm";
import z from "zod";
import { extractPosting, type ExtractedPosting } from "../services/llmExtract.js";


export const router = Router();

router.post("/", async (req, res) => {
  const parsed = createApplicationSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({
    error: z.flattenError(parsed.error)
  })

  const {company, role, jobDescription, platform } = parsed.data;

  let jobUrl: string | null = null;
  if (parsed.data.jobUrl) {
    jobUrl = parsed.data.jobUrl;
  }

  // "" and "not given" both mean the post didn't say, saved as null
  let jobType: string | null = null;
  if (parsed.data.jobType) {
    jobType = parsed.data.jobType
  }

  const [newApp] = await database
    .insert(applications)
    .values({company, role, jobDescription, platform, jobUrl, jobType, currentStage: "applied" })
    .returning();

  if (!newApp) {
    return res.status(500).json({
      error: "Failed to create application"
    })
  }

  await database.insert(stageEvents)
    .values({
      applicationId: newApp.id,
      stage: "applied"
    })
  // v2: this ask the AI to read the JD instead of taking manually typed skills.
  // it's also wrapped in try/catch so a flaky free-tier API failure doesn't stop the application itself from saving. Extraction can be retried later.
  try {
    const posting = await extractPosting(jobDescription);
    if (posting.requirements.length > 0) {
      await database.insert(jobRequirements).values(
        posting.requirements.map((requirement) => ({
          applicationId: newApp.id,
          requirement,
          source: "ai",
        }))
      )
    }

    await database
      .update(applications)
      .set({degree: posting.degree, minYears: posting.minYears})
      .where(eq(applications.id, newApp.id))
  } catch (error) {
    console.error("Extraction failed, application still saved:", error)
  }

  res.status(201).json(newApp);
})

router.get("/", async(_req, res) => {
  const all = await database
    .select()
    .from(applications)
    .orderBy(desc(applications.dateApplied));

  res.json(all);
})
  
router.patch("/:id/stage", async (req, res) => {
  const parsed = updateStageSchema.safeParse(req.body);

  if(!parsed.success) {
    return res.status(400).json({
      error: z.flattenError(parsed.error)
    })
  }

  const id = Number(req.params.id);
  const { stage } = parsed.data;

  await database
    .update(applications)
    .set({
      currentStage: stage
    })
    .where(
      eq(applications.id, id)
    )

  await database
    .insert(stageEvents)
    .values({
    applicationId: id, stage
  })

  res.json({
    id, stage
  })
})

router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);

  await database
    .delete(stageEvents)
      .where(eq(stageEvents.applicationId, id));
  await database
    .delete(jobRequirements)
      .where(eq(jobRequirements.applicationId, id));
  await database
    .delete(notes)
      .where(eq(notes.applicationId, id));
  await database
    .delete(applications)
      .where(eq(applications.id, id))

  res.status(204).send();
})

/**
 * PATCH /applications/:id/date
 * Lets you correct the date an application was filed under.
*/
router.patch("/:id/date", async (req, res) => {
  const parsed = updateDateSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      error: z.flattenError(parsed.error)
    })
  }

  const id = Number(req.params.id);

  // Noon UTC instead of midnight, so the calendar doesnt slip day before or after
  // when it's shown in a different time zone
  const newDate = new Date(`${parsed.data.dateApplied}T12:00:00Z`);

  const year = newDate.getUTCFullYear();
  // The format check for example ("2026-13-45" through, but that isn't a real date)
  if (Number.isNaN(newDate.getTime()) || year < 2000 || year > 2100) {
    return res.status(400).json({
      error: "That isn't a real date"
    });
  }

  await database.update(applications)
    .set({
      dateApplied: newDate
    })
    .where(
      eq(
        applications.id, id
      ));
  res.json({
    id, dateApplied: newDate
  })
})

/**
 * PATCH /applications/:id/details
 * This can change the platform and link of an application
*/

router.patch("/:id/details", async (req, res) => {
  const parsed = updateDetailsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({error: z.flattenError(parsed.error)})
  }

  const id = Number(req.params.id);
  const { platform } = parsed.data;

  // An empty string means the link was cleared
  let jobUrl: string | null = null;
  if (parsed.data.jobUrl !== "") {
    jobUrl = parsed.data.jobUrl
  }

  let jobType: string | null = null;
  if (parsed.data.jobType !== "") {
    jobType = parsed.data.jobType;
  }

  await database
    .update(applications)
      .set({
        platform, jobUrl, jobType
      })
        .where((
          eq(applications.id, id)
        ))

  res.json({ id, platform, jobUrl, jobType })
})

type TimelineItem = {
  kind: "stage" | "note";
  id: number;
  date: Date;
  // for stage name and notes
  text: string;
};


/**
 * GET /applications/:id/timeline
 * Stage changes and notes in one list, oldest first
*/
router.get("/:id/timeline",  async (req, res) => {
  const id = Number(req.params.id);


  const events = await database.select().from(stageEvents).where(eq(stageEvents.applicationId, id));
  const noteRows = await database.select().from(notes).where(eq(notes.applicationId, id));

  const items: TimelineItem[] = [];

  for (const event of events) {
    items.push({
      kind: "stage",
      id: event.id,
      date: event.occurredAt,
      text: event.stage
    })
  }

  for (const note of noteRows) {
     items.push({ 
      kind: "note", 
      id: note.id, 
      date: note.createdAt, 
      text: note.body 
    });
  }

  items.sort((a, b) => 
    a.date.getTime() - b.date.getTime()
  );

  res.json(items);
})

router.post("/:id/notes", async (req, res) => {
  const parsed = noteSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      error: z.flattenError(parsed.error)
    })
  }

  const id = Number(req.params.id);
  const [existing] = await database
    .select({ id: applications.id })
    .from(applications)
    .where(eq(applications.id, id));

  if (!existing) {
    return res.status(404).json({ error: "Application not found" });
  }

  const [newNote] = await database
    .insert(notes)
    .values({ 
      applicationId: id, 
      body: parsed.data.body 
    })
    .returning();

  res.status(201).json(newNote);
});

router.patch("/:id/notes/:noteId", async (req, res) => {
  const parsed = noteSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: z.flattenError(parsed.error)
    })
  }
  
  const id = Number(req.params.id);
  const noteId = Number(req.params.noteId);

  const updated = await database
    .update(notes)
    .set({
      body: parsed.data.body
    })
    .where(and(
      eq(notes.id, noteId), eq(notes.applicationId, id)
    ))
    .returning();
  
  if (updated.length === 0) {
    return res.status(404).json({
      error: "Note not found"
    })
  }

  await database
    .update(notes)
    .set({ body: parsed.data.body })
    .where(and(eq(notes.id, noteId), eq(notes.applicationId, id)));

  res.json({
    id: noteId,
    body: parsed.data.body
  })
})

/**
 * DELETE /applications/:id/notes/:noteId
*/
router.delete("/:id/notes/:noteId", async (req, res) => {
  const id = Number(req.params.id);
  const noteId = Number(req.params.noteId);

  const deleted = await database
  .delete(notes)
  .where(and(eq(notes.id, noteId), eq(notes.applicationId, id)))
  .returning();

  if (deleted.length === 0) {
    return res.status(404).json({ error: "Note not found" });
  }

  await database
    .delete(notes)
    .where(and(
      eq(notes.id, noteId), eq(notes.applicationId, id)
    ))

  res.status(204).send();
})

router.delete("/:id/stage-events/:eventId", async (req, res) => {
  const id = Number(req.params.id);
  const eventId = Number(req.params.eventId);

  // All of this application's stage changes, oldest first
  const events = await database
    .select()
    .from(stageEvents)
    .where(eq(stageEvents.applicationId, id))
    .orderBy(asc(stageEvents.occurredAt), asc(stageEvents.id));

  const target = events.find((event) => event.id === eventId);
  if (!target) {
    return res.status(404).json({
      error: "Stage entry not found"
    });
  }

  // The first entry is where the application started, so it stays
  const first = events[0];
  if (first && first.id === eventId) {
    return res.status(400).json({
      error: "The first entry can't be deleted"
    });
  }

  // What's left after the delete, the last one is the new current stage
  const remaining = events.filter((event) => event.id !== eventId);
  const latest = remaining[remaining.length - 1];

  if (!latest) {
    return res.status(500).json({
      error: "Nothing left in the history"
    })
  }

  // A transaction makes both changes succeed or fail together, so the
  // history and the current stage can't end up disagreeing

  await database.transaction(async (transaction) => {
    await transaction.delete(stageEvents).where(eq(stageEvents.id, eventId));
    await transaction
      .update(applications)
      .set({
        currentStage: latest.stage
      })
      .where(
        eq(applications.id, id)
      )
  });

  res.json({
    currentStage: latest.stage
  })
})

/**
 * POST /applications/:id/reread
 * Reads a saved posting again, for applications filed before the degree
 * and years were extracted. It only fills in skills if there are none.
 */
router.post("/:id/reread", async (req, res) => {
  const id = Number(req.params.id);

  const [existing] = await database
    .select()
    .from(applications)
    .where(eq(applications.id, id));

  if (!existing) {
    return res.status(404).json({
      error: "Application not found"
    })
  }

  let posting: ExtractedPosting;
  try {
    posting = await extractPosting(existing.jobDescription);
  } catch (error) {
    console.error("Reading the posting again failed:", error);
    return res.status(502).json({ 
      error: "Couldn't read the posting. Try again in a minute." 
    });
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
      })) 
    );
  }

  res.json({
    degree: posting.degree, minYears: posting.minYears
  })
})