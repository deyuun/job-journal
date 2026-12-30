import { useEffect, useRef, useState } from "react";

type ConfirmDeleteProps = {
  company: string;
  onDelete: () => Promise<void>;
  onClose: () => void;
};

// A popup that asks before an entry is deleted
export default function ConfirmDelete({ company, onDelete, onClose }: ConfirmDeleteProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // showModal is what puts it on top and keeps the keyboard inside
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();

    return () => {
      dialog?.close();
    };
  }, []);

  async function handleDelete() {
    setBusy(true);
    setError("");

    try {
      await onDelete();
      onClose();
    } catch {
      setError("Couldn't delete it. Try again in a minute.");
      setBusy(false);
    }
  }

  // The dialog itself is only hit when someone clicks outside the paper
  function handleClick(event: React.MouseEvent<HTMLDialogElement>) {
    if (event.target === dialogRef.current && busy === false) {
      onClose();
    }
  }

  // Runs when someone presses Escape
  function handleCancel(event: React.SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    if (busy === false) {
      onClose();
    }
  }

  let deleteLabel = "Delete";
  if (busy) {
    deleteLabel = "Deleting...";
  }

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      aria-labelledby="confirm-title"
      onClick={handleClick}
      onCancel={handleCancel}
    >
      <div className="confirm-body">
        <h2 id="confirm-title">Delete {company}?</h2>
        <p>This removes the entry, its logbook and its notes. It can't be undone.</p>
        {error !== "" && <p className="delete-error">{error}</p>}

        {/* Keep it comes first, so pressing Enter by accident deletes nothing */}
        <div className="confirm-actions">
          <button type="button" onClick={onClose} disabled={busy}>
            Keep it
          </button>
          <button type="button" className="confirm-yes" onClick={handleDelete} disabled={busy}>
            {deleteLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}