import z from "zod";

export const PLATFORMS = [
  "LinkedIn",
  "Upwork",
  "Facebook",
  "Indeed",
  "Freeup",
  "Kalibrr",
  "Gigacx",
  "Galasya",
  "Jobstreet",
  "Bossjob",
  "OnlineJobs",
  "Naukrigulf",
  "JobsLin",
  "Uplift",
  "Others",
] as const;

// The job types it can pick. Keep in sync with JOB_TYPES in the frontend's api
export const JOB_TYPES = ["Onsite", "Hybrid", "Remote"] as const;

// "" means the post didn't say
const optionalJobType = z.union([z.literal(""), z.enum(JOB_TYPES)]);
// true only for real http:// or https:// links
function isHttpLink(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol === "http:" || url.protocol === "https:") {
      return true;
    } else {
      return false;
    }
  } catch {
    return false;
  }
}

// "" means  no link was given. Anything else must be a real http(s) link.
// Why not allow any link: it ends up in an href, and a link like
// javascript:alert(1) runs code when someone clicks it.
const optionalJobUrl = z
  .string()
  .refine(
    (value) => value === "" || isHttpLink(value),
    "Use a full link that starts with http:// or https://",
)

const validDate = z.string().max(40).refine((value) => !Number.isNaN(Date.parse(value)), {
  message: "Not a valid date",
});

export const createApplicationSchema = z.object({
  company: z.string().min(1, "Company is required"),
  role: z.string().min(1, "Role is required"),
  jobDescription: z.string().min(1, "Paste the job description"),
  // requirements: z.array(z.string()).optional(),
  platform: z.enum(PLATFORMS, { error: "Pick the platform" }),
  jobUrl: optionalJobUrl.optional(),
  jobType: optionalJobType.optional(),
})

export const updateStageSchema = z.object({
  stage: z.enum([
    "applied", "screen", "assessment", "interview",
    "final", "offer", "rejected", "ghosted"
  ])
})

// This shape requires the AI to respond in. This validates the AI's JSON response
// against this before trusting it, the same way it validates the incoming request bodies.
export const extractedPostingSchema = z.object({
  requirements: z.array(z.string()),
  degree: z.string().optional(),
  minYears: z.number().nullable().optional(),
})

// Shape of a date edit. The date input on the page sends "YYYY-MM-DD"
export const updateDateSchema = z.object({
  dateApplied: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use the format YYYY-MM-DD"),
})

// Shape an edit to the platform and link from the expanded row
export const updateDetailsSchema = z.object({
  platform: z.enum(PLATFORMS, { error: "Pick the platform" }),
  jobUrl: optionalJobUrl,
  jobType: optionalJobType,
})

// The shape of a note, used for both adding and editing. 
// trim() runs first, so a note made only of spaces counts as empty
export const noteSchema = z.object({
  body: z.string().trim().min(1, "Write something first").max(2000, "Keep a note under 2000 characters"),
})

export const guestEntrySchema = z.object({
  company: z.string().min(1).max(200),
  role: z.string().min(1).max(200),
  jobDescription: z.string().max(20000),
  appliedDate: z.string().max(30),
  stage: z.string().max(30),
  platform: z.string().max(50).nullable(),
  jobUrl: z.string().max(2000).nullable(),
  jobType: z.string().max(30).nullable(),
  stageEvents: z.array(z.object({ stage: z.string().max(30), date: z.string().max(30) })).max(30),
  notes: z.array(z.object({ text: z.string().max(5000), createdAt: validDate })).max(50),
});

export const importSchema = z.object({
  entries: z.array(guestEntrySchema).min(1).max(5),
});