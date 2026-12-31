import { GuestApplication } from "../lib/guestStore";
import { apiFetch, BASE_URL, errorMessage } from "./client";

export type Application = {
  id: number;
  company: string;
  role: string;
  jobDescription: string;
  currentStage: string;
  dateApplied: string;
  platform: string | null;
  jobUrl: string | null;
  jobType: string | null;
  degree: string | null;
  minYears: number | null;
};

// One application with everything in it, for the download
export type ExportedRecord = Omit<Application, "id"> & {
  skills: string[];
  stages: { 
    date: string; 
    text: string 
  }[];
  notes: { 
    date: string; 
    text: string 
  }[];
};

export async function getExport(): Promise<ExportedRecord[]> {
  const res = await apiFetch(`${BASE_URL}/applications/export`);

  if (!res.ok) {
    throw new Error("Failed to load the records to download");
  }

  return res.json();
}

export async function importApplications(entries: GuestApplication[]): Promise<boolean> {
  try {
    const response = await apiFetch(`${BASE_URL}/applications/import`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entries }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function createApplication(input: {
  company: string;
  role: string;
  jobDescription: string;
  platform: string;
  jobUrl: string;
  jobType: string;
  // requirements: string[]; 
}): Promise<Application> {
  let res: Response;
  try {
    res = await apiFetch(`${BASE_URL}/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
  } catch {
    // fetch itself failed: the server is asleep or there's no connection
    throw new Error("Couldn't reach the server. Try again in a minute.");
  }

  if (!res.ok) {
    const message = await errorMessage(res, "Couldn't save the application. Try again in a minute.");
    throw new Error(message);
  }

  return res.json();
}

export async function getApplications(): Promise<Application[]> {
  const res = await apiFetch(`${BASE_URL}/applications`);

  if (!res.ok) {
    throw new Error("Failed to load applications");
  }

  return res.json();
}

export async function deleteApplication(id: number): Promise<void> {
  const res = await apiFetch(`${BASE_URL}/applications/${id}`, {
    method: "DELETE",
  });

  if (!res.ok) {
    throw new Error("Failed to delete application")
  }
}


export async function updateStage(id: number, stage: string): Promise<void> {
  const res = await apiFetch(`${BASE_URL}/applications/${id}/stage`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json"},
    body: JSON.stringify({
      stage: stage
    }),
  });

  if (!res.ok) {
    throw new Error("Failed to update stage")
  }
}

export async function updateDate(id: number, dateApplied: string): Promise<void> {
  const res = await apiFetch(`${BASE_URL}/applications/${id}/date`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ dateApplied }),
  })

  if (!res.ok) {
    throw new Error("Failed to update date")
  }
}

export async function updateDetails(id: number, platform: string, jobUrl: string, jobType: string): Promise<void> {
  const res = await apiFetch(`${BASE_URL}/applications/${id}/details`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      platform, jobUrl, jobType
    })
  })

  if (!res.ok) {
    throw new Error("Failed to update details")
  }
}

// Reads a saved posting again, to fill in the degree and years
export async function rereadPosting(id: number): Promise<void> {
  let res: Response;
  try {
    res = await apiFetch(`${BASE_URL}/applications/${id}/reread`, {
      method: "POST",
    });
  } catch {
    // fetch itself failed: the server is asleep or there's no connection
    throw new Error("Couldn't reach the server. Try again in a minute.");
  }

  if (!res.ok) {
    const message = await errorMessage(res, "Couldn't read the posting. Try again in a minute.");
    throw new Error(message);
  }
}