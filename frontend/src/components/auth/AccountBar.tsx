import { useEffect, useRef, useState } from "react";
import { deleteAccount, getExport, signOutUser } from "../../api";
import { downloadCsv, recordsToCsv } from "../../lib/csv";
import { toDateInputValue } from "../../lib/dates";

type Props = {
  email: string;
};

export default function AccountBar({ email }: Props) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);

  // Closes the menu when someone clicks elsewhere or presses Escape
  useEffect(() => {
    if (open === false) {
      return;
    }

    function handleClick(event: MouseEvent) {
      const clickedInside = menuRef.current?.contains(event.target as Node);
      if (clickedInside === false) {
        setOpen(false);
      }
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  function toggleMenu() {
    if (open) {
      setOpen(false);
      return;
    }

    // Always start from the plain menu, never from an old confirmation
    setConfirming(false);
    setError("");
    setDownloadError("");
    setOpen(true);
  }

  async function handleSignOut() {
    await signOutUser();
  }

  async function handleDownload() {
    setDownloading(true);
    setDownloadError("");

    try {
      const records = await getExport();

      if (records.length === 0) {
        setDownloadError("There's nothing to download yet.");
      } else {
        const today = toDateInputValue(new Date().toISOString());
        downloadCsv(recordsToCsv(records), `job-journal-${today}.csv`);
        setOpen(false);
      }
    } catch {
      setDownloadError("Couldn't get your records. Try again in a moment.");
    }

    setDownloading(false);
  }

  async function handleDelete() {
    setBusy(true);
    setError("");

    const result = await deleteAccount();

    if (!result.ok) {
      setError(result.error);
      setBusy(false);
      return;
    }

    // Nothing else to do. The page notices the missing session by itself
  }

  let deleteLabel = "Yes, delete everything";
  if (busy) {
    deleteLabel = "Deleting...";
  }

  let downloadLabel = "Download my records";
  if (downloading) {
    downloadLabel = "Getting your records...";
  }

  // Phones show this letter instead of the whole address
  const initial = email.charAt(0).toUpperCase();

  return (
    <div className="account-bar">
      <div className="account-menu" ref={menuRef}>
        <button
          className="account-trigger"
          onClick={toggleMenu}
          aria-expanded={open}
          aria-label={`Account menu for ${email}`}
          title={email}
        >
          <span className="account-initial" aria-hidden="true">{initial}</span>
          <span className="account-email">{email}</span>
          <span className="account-caret" aria-hidden="true">▾</span>
        </button>

        {open && (
          <div className="account-panel">
            <p className="account-panel-email">{email}</p>
            {confirming === false && (
              <>
                <button className="account-item" onClick={handleDownload} disabled={downloading}>
                  {downloadLabel}
                </button>
                {downloadError !== "" && <p className="account-error" role="alert">{downloadError}</p>}
                <button className="account-item" onClick={handleSignOut}>
                  Sign out
                </button>
                <button
                  className="account-item account-danger"
                  onClick={() => setConfirming(true)}
                >
                  Delete account
                </button>
              </>
            )}

            {confirming && (
              <div className="delete-confirm">
                <p>This removes your account and every entry in it for good. It can't be undone.</p>

                {error !== "" && <p className="delete-error">{error}</p>}

                <div className="delete-actions">
                  <button className="delete-yes" onClick={handleDelete} disabled={busy}>
                    {deleteLabel}
                  </button>
                  <button
                    className="link-button"
                    onClick={() => setConfirming(false)}
                    disabled={busy}
                  >
                    keep my account
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}