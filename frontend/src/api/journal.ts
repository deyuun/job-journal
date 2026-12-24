import { apiFetch, BASE_URL } from "./client";

export type TimelineItem = {
  kind: "stage" | "note";
  id: number;
  date: string;
  text: string;
}

// TIMELINE and NOTES

export async function getTimeline(id: number): Promise <TimelineItem[]> {
  const res = await apiFetch(`${BASE_URL}/applications/${id}/timeline`);
  if (!res.ok) {
    throw new Error("Failed to load the Timeline")
  }
  return res.json();
}

export async function addNote(id: number, body: string): Promise<void>{
  const res = await apiFetch(`${BASE_URL}/applications/${id}/notes`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      body
    })
  })

  if (!res.ok) {
    throw new Error("Failed to add the role");
  }
}


export async function updateNote(id: number, noteId: number, body: string): Promise<void> {
  const res = await apiFetch(`${BASE_URL}/applications/${id}/notes/${noteId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ body })
  })

  if (!res.ok) {
    throw new Error("Failed to update the note");
  }
}

export async function deleteNote(id: number, noteId: number): Promise<void> {
  const res = await apiFetch(`${BASE_URL}/applications/${id}/notes/${noteId}`, {
    method: "DELETE",
  })

  if (!res.ok) {
    throw new Error(
      "Failed to delete the role"
    )
  }
}

export async function deleteStageEvent(id: number, eventId: number): Promise<void> {
  const res = await apiFetch(`${BASE_URL}/applications/${id}/stage-events/${eventId}`, {
    method: "DELETE",
  })

  if (!res.ok) {
    throw new Error("Failed to delete the stage entry")
  }
}