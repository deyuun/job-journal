import { useState } from "react";
import { importApplications } from "../../api";
import { loadGuestEntries, clearGuestEntries } from "../../lib/guestStore";
import { countGuestEntries } from "../../lib/guestStore";

type ImportCardProps = {
  count: number;
  onDone: (imported: boolean) => void;
  onLater: () => void;
};

export function ImportCard({ count, onDone, onLater }: ImportCardProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  async function addThem() {
    setBusy(true);
    setError("");
    const ok = await importApplications(loadGuestEntries());
    if (ok) {
      clearGuestEntries();
      onDone(true);
    } else {
      setError("That did not work. Your entries are still safe in this browser. Try again.");
      setBusy(false);
    }
  }

  function discardThem() {
    clearGuestEntries();
    onDone(false);
  }

  let word = "entries";
  if (count === 1) {
    word = "entry";
  }

  let label = "Add to my account"; 
  if (busy) { 
    label = "Adding..."; 
  }

  const squares = [];
  for (let i = 0; i < count; i++) {
    squares.push(<span key={i} className="import-square"></span>);
  }

  return (
    <div className="import-card">
      <span className="guest-stamp import-stamp">GUEST</span>

      <h2>Keep your guest entries?</h2>
      <p className="import-text">
        You filed {count} {word} as a guest. Add them to your account?
      </p>

      <div className="import-squares" aria-hidden="true">
        {squares}
      </div>

      {error !== "" && <p className="auth-error">{error}</p>}

      <div className="import-actions">
        <button type="button" className="file-btn" onClick={addThem} disabled={busy}>
          {label}
        </button>

        <button type="button" className="guest-link" onClick={onLater} disabled={busy}>
          Not now
        </button>

        {confirmingDiscard === false && (
          <button type="button" className="guest-link" onClick={() => setConfirmingDiscard(true)}>
            No thanks, discard them
          </button>
        )}
        {confirmingDiscard && (
          <>
            <button type="button" className="guest-link" onClick={discardThem}>
              Yes, discard for good
            </button>
            <button type="button" className="guest-link" onClick={() => setConfirmingDiscard(false)}>
              Keep them
            </button>
          </>
        )}
      </div>
    </div>
  );
}