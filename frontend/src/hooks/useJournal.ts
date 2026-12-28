import { useContext, useEffect, useState } from "react";
import { addNote, deleteNote, deleteStageEvent, getTimeline, TimelineItem, updateNote } from "../api";
import { GuestContext } from "../lib/guestContext";
import { toTimeline } from "../lib/guestAdapter";
import {
  loadGuestEntries,
  addGuestNote,
  updateGuestNote,
  deleteGuestNote,
  deleteGuestStageEvent,
} from "../lib/guestStore";

export function useJournal(applicationId: number, currentStage: string) {
  const isGuest = useContext(GuestContext);
  const [items, setItems] = useState<TimelineItem[] | null>(null);
  const [error, setError] = useState("");

  async function load() {
    if (isGuest) {
      const entries = loadGuestEntries();
      const entry = entries.find((one) => one.id === applicationId);
      if (entry === undefined) {
        setItems([]);
      } else {
        setItems(toTimeline(entry));
      }
      return;
    }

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

    if (isGuest) {
      const saved = addGuestNote(applicationId, trimmed);
      if (saved === false) {
        setError("Couldn't save the note");
        return false;
      }
      setError("");
      load();
      return true;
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

    if (isGuest) {
      const saved = updateGuestNote(applicationId, noteId, trimmed);
      if (saved === false) {
        setError("Couldn't save the change");
        return false;
      }
      setError("");
      load();
      return true;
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
    if (isGuest) {
      const saved = deleteGuestNote(applicationId, noteId);
      if (saved === false) {
        setError("Couldn't delete the note");
        return false;
      }
      load();
      return true;
    }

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
    if (isGuest) {
      const saved = deleteGuestStageEvent(applicationId, eventId);
      if (saved === false) {
        setError("Couldn't remove the stage entry");
        return false;
      }
      setError("");
      load();
      return true;
    }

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

  return { 
    items, 
    error, 
    add, 
    edit, 
    removeNote, 
    removeStage 
  };
}