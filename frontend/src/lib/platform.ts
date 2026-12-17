// Keep in sync with PLATFORMS in the backend validator
export const PLATFORMS = [
  "LinkedIn", "Upwork", "Facebook", "Indeed", "FreeUp", "Kalibrr", "Gigcx",
  "Galasya", "Jobstreet", "BossJob", "OnlineJobs", "Naukrigulf", "JobsLin",
  "Uplilft", "Others",
];

export const JOB_TYPES = ["Onsite", "Hybrid", "Remote"];

const PLATFORM_COLORS: Record<string, string> = {
  LinkedIn: "#0A66C2",
  Facebook: "#1877F2",
  Upwork: "#14A800",
  Indeed: "#2164F3",
  Kalibrr: "#2D6CDF",
  Jobstreet: "#0D3880",
  Naukrigulf: "#509e6e",   
  FreeUp: "var(--ink-soft)",      // TODO: add brand hex
  Gigcx: "var(--ink-soft)",       // TODO: add brand hex
  Galasya: "var(--ink-soft)",     // TODO: add brand hex
  BossJob: "var(--ink-soft)",     // TODO: add brand hex
  OnlineJobs: "var(--ink-soft)",  // TODO: add brand hex
  JobsLin: "var(--ink-soft)",     // TODO: add brand hex
  Uplilft: "var(--ink-soft)",     // TODO: add brand hex
  Others: "var(--ink-soft)",
}

export function platformColor(platform: string): string {
  const color = PLATFORM_COLORS[platform];

  if (color) {
    return color
  }
  return "var(--ink-soft)";
}