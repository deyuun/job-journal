const ENTRIES_KEY = "jobjournal-guest-entries";
const MODE_KEY = "jobjournal-guest-mode";

export const GUEST_LIMIT = 5;

export type GuestNote = { id: number; text: string; createdAt: string };
export type GuestStageEvent = { id: number; stage: string; date: string };

export type GuestApplication = {
  id: number;
  company: string;
  role: string;
  jobDescription: string;
  appliedDate: string;
  stage: string;
  platform: string | null;
  jobUrl: string | null;
  jobType: string | null;
  stageEvents: GuestStageEvent[];
  notes: GuestNote[];
};

export type NewGuestEntry = {
  company: string;
  role: string;
  jobDescription: string;
  appliedDate: string;
  platform: string | null;
  jobUrl: string | null;
  jobType: string | null;
};

type SaveResult = { 
  ok: boolean; 
  error: string 
};

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function nextId(items: { id: number }[]): number {
  let biggest = 0;
  for (const item of items) {
    if (item.id > biggest) {
      biggest = item.id;
    }
  }
  return biggest + 1;
}

export function loadGuestEntries(): GuestApplication[] {
  try {
    const text = localStorage.getItem(ENTRIES_KEY);
    if (text === null) {
      return [];
    }
    const data = JSON.parse(text);
    if (Array.isArray(data)) {
      return data;
    }
    return [];
  } catch {
    return [];
  }
}

function saveEntries(entries: GuestApplication[]): boolean {
  try {
    localStorage.setItem(ENTRIES_KEY, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}

export function countGuestEntries(): number {
  return loadGuestEntries().length;
}

export function clearGuestEntries(): void {
  try {
    localStorage.removeItem(ENTRIES_KEY);
  } catch {
    // nothing to clear if the browser blocks storage
  }
}

// Finds one entry, lets the caller change it, then saves the whole list
function changeEntry(id: number, change: (entry: GuestApplication) => void): boolean {
  const entries = loadGuestEntries();
  for (const entry of entries) {
    if (entry.id === id) {
      change(entry);
      return saveEntries(entries);
    }
  }
  return false;
}

export function addGuestEntry(input: NewGuestEntry): SaveResult {
  const entries = loadGuestEntries();
  if (entries.length >= GUEST_LIMIT) {
    return { 
      ok: false, 
      error: `Guest mode holds ${GUEST_LIMIT} entries. Sign in to add more.` 
    };
  }
  entries.push({
    id: nextId(entries),
    company: input.company,
    role: input.role,
    jobDescription: input.jobDescription,
    appliedDate: input.appliedDate,
    stage: "applied",
    platform: input.platform,
    jobUrl: input.jobUrl,
    jobType: input.jobType,
    stageEvents: [{ 
      id: 1, 
      stage: "applied", 
      date: input.appliedDate 
    }],
    notes: [],
  });
  if (saveEntries(entries) === false) {
    return { 
      ok: false, 
      error: "Your browser would not save this entry (private window or full storage)." 
    };
  }
  return { 
    ok: true, 
    error: "" 
  };
}

export function setGuestStage(id: number, stage: string): boolean {
  return changeEntry(id, (entry) => {
    entry.stage = stage;
    entry.stageEvents.push({ 
      id: nextId(entry.stageEvents), 
      stage, 
      date: today() 
    });
  });
}

export function setGuestDate(id: number, date: string): boolean {
  return changeEntry(id, (entry) => {
    entry.appliedDate = date;
  });
}

export function setGuestDetails(
  id: number,
  platform: string | null,
  jobUrl: string | null,
  jobType: string | null
): boolean {
  return changeEntry(id, (entry) => {
    entry.platform = platform;
    entry.jobUrl = jobUrl;
    entry.jobType = jobType;
  });
}

export function deleteGuestEntry(id: number): boolean {
  const entries = loadGuestEntries();
  const kept = entries.filter((entry) => entry.id !== id);
  return saveEntries(kept);
}

export function addGuestNote(id: number, text: string): boolean {
  return changeEntry(id, (entry) => {
    entry.notes.push({ 
      id: nextId(entry.notes), 
      text, createdAt: 
      new Date().toISOString() 
    });
  });
}

export function updateGuestNote(id: number, noteId: number, text: string): boolean {
  return changeEntry(id, (entry) => {
    for (const note of entry.notes) {
      if (note.id === noteId) {
        note.text = text;
      }
    }
  });
}

export function deleteGuestNote(id: number, noteId: number): boolean {
  return changeEntry(id, (entry) => {
    entry.notes = entry.notes.filter((note) => note.id !== noteId);
  });
}

// Same rule as the server: the first entry stays. Stage goes back to the last one left
export function deleteGuestStageEvent(id: number, eventId: number): boolean {
  const entries = loadGuestEntries();

  for (const entry of entries) {
    if (entry.id === id) {
      if (entry.stageEvents.length === 0 || entry.stageEvents[0].id === eventId) {
        return false;
      }
      entry.stageEvents = entry.stageEvents.filter((event) => event.id !== eventId);
      entry.stage = entry.stageEvents[entry.stageEvents.length - 1].stage;
      return saveEntries(entries);
    }
  }

  return false;
}

export function isGuestMode(): boolean {
  try {
    return localStorage.getItem(MODE_KEY) === "yes";
  } catch {
    return false;
  }
}

export function startGuestMode(): void {
  try {
    localStorage.setItem(MODE_KEY, "yes");
  } catch {
    // the app still works for this visit it just won't remember the choice
  }
}

export function stopGuestMode(): void {
  try {
    localStorage.removeItem(MODE_KEY);
  } catch {
    // nothing to remove
  }
}