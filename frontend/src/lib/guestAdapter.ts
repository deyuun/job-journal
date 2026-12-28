import type { Application, TimelineItem } from "../api";
import type { GuestApplication } from "./guestStore";

// Turns a stored guest entry into the shape the screens already expect.
// Fields guests can't have (AI results) are filled with empty values.
export function toApplication(entry: GuestApplication): Application {
  return {
    id: entry.id,
    company: entry.company,
    role: entry.role,
    jobDescription: entry.jobDescription,
    dateApplied: entry.appliedDate,
    currentStage: entry.stage,
    platform: entry.platform,
    jobUrl: entry.jobUrl,
    jobType: entry.jobType,
    degree: null,
    minYears: null,
  };
}

// Same idea for the logbook: stage entries and notes in one list
export function toTimeline(entry: GuestApplication): TimelineItem[] {
  const items: TimelineItem[] = [];

  for (const event of entry.stageEvents) {
    items.push({ 
      kind: "stage", 
      id: event.id, 
      date: event.date, 
      text: event.stage 
    });
  }

  for (const note of entry.notes) {
    items.push({ 
      kind: "note", 
      id: note.id, 
      date: note.createdAt, 
      text: note.text 
    });
  }

  items.sort((a, b) => a.date.localeCompare(b.date));
  return items;
}