import { useState } from "react";
import { importApplications } from "../../api";
import { loadGuestEntries, clearGuestEntries } from "../../lib/guestStore";

type ImportCardProps = {
  count: number;
  onDone: () => void;
};

export function ImportCard({ count, onDone }: ImportCardProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  async function addThem() {
    setBusy(true);
    setError("");
    const ok = await importApplications(loadGuestEntries());
    if (ok) {
      clearGuestEntries();
      onDone();
    } else {
      setError("That did not work. Your entries are still safe in this browser. Try again.");
      setBusy(false);
    }
  }

  function discardThem() {
    clearGuestEntries();
    onDone();
  }

  let word = "entries";
  if (count === 1) {
    word = "entry";
  }

  let label = "Add them"; 
  if (busy) { 
    label = "Adding..."; 
  }

  return (
    <div className="import-card">
      <h2>Bring your trial with you?</h2>
      <p>You logged {count} {word} before signing in. Add them to your account?</p>
      {error !== "" && <p className="form-error">{error}</p>}
      <div className="import-actions">
        <button type="button" onClick={addThem} disabled={busy}>
          {label}
        </button>
        {confirmingDiscard === false && (
          <button type="button" className="guest-link" onClick={() => setConfirmingDiscard(true)}>
            Discard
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