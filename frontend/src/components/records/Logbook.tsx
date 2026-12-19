import { useEffect, useState } from "react";
import { addNote, deleteNote, deleteStageEvent, getTimeline, TimelineItem, updateNote } from "../../api";
import { timelineDate } from "../../lib/dates";
import { stageClass } from "../../lib/stages";

type Props = {
  applicationId: number;
  currentStage: string;
  // Called after a stage entry is deleted, because the application's stage can change
  onChanged: () => void;
}

export default function Logbook({applicationId, currentStage, onChanged}: Props) {
  // The entries of this application. null means they haven't loaded yet
  const [items, setItems] = useState<TimelineItem[] | null>(null);

  // The text in the "write a note" box
  const [noteDraft, setNoteDraft] = useState('');
  // The note being edited: its id and the text so far. null means none
  const [editingNote, setEditingNote] = useState<{id: number; text: string} | null>(null);

  const [noteError, setNoteError] = useState('');

  async function loadTimeline() {
    try {
      const result = await getTimeline(applicationId);
      setItems(result);
    } catch {
      setItems([]);
      setNoteError("Couldn't load the journal");
    }
  }

  useEffect(() => {
    loadTimeline();
  }, [applicationId, currentStage]);

  async function handleAddNote() {
    const text = noteDraft.trim();

    if (text === "") {
      return;
    }

    try {
      await addNote(applicationId, text);
    } catch {
      setNoteError("Couldn't save the note");
      return;
    }

    setNoteDraft("");
    setNoteError("");
    loadTimeline();
  }

  async function handleSaveNoteEdit() {
    if (editingNote === null) {
      return;
    }

    const text = editingNote.text.trim();
    if (text === "") {
      setNoteError("A note can't be empty. Delete it instead");
      return;
    }

    try {
      await updateNote(applicationId, editingNote.id, text);
    } catch {
      setNoteError("Couldn't save the change");
      return;
    }

    setEditingNote(null);
    setNoteError("");
    loadTimeline();
  }

  async function handleDeleteNote(noteId: number) {
    const confirmed = window.confirm("Delete this note? This can't be undone")
  
    if (!confirmed) {
      return
    }
  
    try {
      await deleteNote(applicationId, noteId);
    } catch {
      setNoteError("Couldn't delete the note")
      return
    }
  
    if (editingNote !== null && editingNote.id === noteId) {
      setEditingNote(null);
    }
  
    loadTimeline();
  }

  async function handleDeleteStageEvent(eventId: number) {
    const confirmed = window.confirm(
        "Remove this stage change? If it's the latest one, the application goes back to the stage before it."
    )
  
    if (!confirmed) {
      return;
    }
  
    try {
      await deleteStageEvent(applicationId, eventId);
    } catch {
      setNoteError("Couldn't remove the stage entry");
      return
    }
  
    setNoteError('');
    loadTimeline();
    onChanged();
  }

  // The first stage entry is where the application started, so it gets no del
  let firstStageId = -1;
  if (items !== null) {
    for (const entry of items) {
      if (entry.kind === "stage") {
        firstStageId = entry.id;
        break;
      }
    }
  }

  return (
    <div style={{ marginBottom: 12 }}>
      <div className="logbook">Logbook:</div>

      {items === null && (
        <p style={{ color: "var(--ink-soft)", fontSize: 12, margin: 0 }}>Retrieving journal entries...</p>
      )}

      {items !== null && (
        <div style={{ maxHeight: 220, overflow: "auto" }}>
          {items.map((item) => {
            let isEditingThis = false;
            let editText = "";
            if (editingNote !== null && item.kind === "note" && editingNote.id === item.id) {
              isEditingThis = true;
              editText = editingNote.text;
            }

            return (
              <div
                key={`${item.kind}-${item.id}`}
                style={{
                  display: "flex",
                  gap: 12,
                  padding: "6px 0",
                  borderBottom: "1px dotted var(--rule)",
                }}
              >
                <div
                  style={{
                    fontFamily: "IBM Plex Mono, monospace",
                    fontSize: 12,
                    color: "var(--ink-soft)",
                    width: 96,
                    flexShrink: 0,
                  }}
                >
                  {timelineDate(item.date)}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  {item.kind === "stage" && (
                    <span style={{ fontFamily: "IBM Plex Mono, monospace", fontSize: 12 }}>
                      <span
                        className={`tab ${stageClass(item.text)}`}
                        style={{ display: "inline-block", height: 12, marginRight: 8 }}
                      />
                      {item.text}
                    </span>
                  )}

                  {item.kind === "note" && !isEditingThis && (
                    <div className="note-text">{item.text}</div>
                  )}

                  {item.kind === "note" && isEditingThis && (
                    <div>
                      <textarea
                        className="note-box"
                        value={editText}
                        onChange={(e) => setEditingNote({ id: item.id, text: e.target.value })}
                      />
                      <button className="link-button" onClick={handleSaveNoteEdit}>
                        save
                      </button>
                      <button className="link-button" onClick={() => setEditingNote(null)}>
                        cancel
                      </button>
                    </div>
                  )}
                </div>

                {item.kind === "note" && !isEditingThis && (
                  <div style={{ flexShrink: 0 }}>
                    <button
                      className="link-button"
                      onClick={() => setEditingNote({ id: item.id, text: item.text })}
                    >
                      edit
                    </button>
                    <button className="link-button danger" onClick={() => handleDeleteNote(item.id)}>
                      del
                    </button>
                  </div>
                )}

                {item.kind === "stage" && item.id !== firstStageId && (
                  <div style={{ flexShrink: 0 }}>
                    <button className="link-button danger" onClick={() => handleDeleteStageEvent(item.id)}>
                      del
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div style={{ marginTop: 8 }}>
        <textarea
          className="note-box"
          style={{ minHeight: 20 }}
          placeholder="Write what happened..."
          value={noteDraft}
          onChange={(e) => setNoteDraft(e.target.value)}
        />
        <button className="link-button" onClick={handleAddNote}>
          add note
        </button>
      </div>

      {noteError !== "" && (
        <p style={{ color: "var(--rust)", fontSize: 12, margin: "6px 0 0" }}>{noteError}</p>
      )}
    </div>
  );
}