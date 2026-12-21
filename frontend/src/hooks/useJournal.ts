import { useEffect, useState } from "react";
import { addNote, deleteNote, deleteStageEvent, getTimeline, TimelineItem, updateNote } from "../api";

export function useJournal(applicationId: number, currentStage: string) {
  const [items, setItems] = useState<TimelineItem[] | null>(null);
  const [error, setError] = useState("");

  async function load() {
    try {
      const result = await getTimeline(applicationId);
      setItems(result);
    } catch {
      setItems([]);
      setError("Couldn't load the journal");
    }
  }

  // Loads when the row opens, and again whenever its stage changes,
  // because a stage change adds an entry to the logbook
  useEffect(() => {
    load();
  }, [applicationId, currentStage]);

  async function add(text: string): Promise<boolean> {
    const trimmed = text.trim();

    if (trimmed === "") {
      return false;
    }

    try {
      await addNote(applicationId, trimmed);
    } catch {
      setError("Couldn't save the note");
      return false;
    }

    setError("");
    load();
    return true;
  }

  async function edit(noteId: number, text: string): Promise<boolean> {
    const trimmed = text.trim();

    if (trimmed === "") {
      setError("A note can't be empty. Delete it instead");
      return false;
    }

    try {
      await updateNote(applicationId, noteId, trimmed);
    } catch {
      setError("Couldn't save the change");
      return false;
    }

    setError("");
    load();
    return true;
  }

  async function removeNote(noteId: number): Promise<boolean> {
    try {
      await deleteNote(applicationId, noteId);
    } catch {
      setError("Couldn't delete the note");
      return false;
    }

    load();
    return true;
  }

  async function removeStage(eventId: number): Promise<boolean> {
    try {
      await deleteStageEvent(applicationId, eventId);
    } catch {
      setError("Couldn't remove the stage entry");
      return false;
    }

    setError("");
    load();
    return true;
  }

  return { items, error, add, edit, removeNote, removeStage };
}
