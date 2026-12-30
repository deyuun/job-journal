import { useEffect, useState } from "react";
import "./styles/base.css";
import "./styles/forms.css";
import "./styles/records.css";
import "./styles/insights.css";
import "./styles/auth.css";
import "./styles/confirm.css";
import "./styles/mobile.css";
import AddApplication from "./pages/AddApplication";
import ApplicationsList from "./pages/ApplicationsList";
import Dashboard from "./pages/Dashboard";
import AccountBar from "./components/auth/AccountBar";
import SignInCard from "./components/auth/SignInCard";
import { useCurrentUser } from "./hooks/useCurrentUser";
import { countGuestEntries, isGuestMode, startGuestMode, stopGuestMode } from "./lib/guestStore";
import { GuestContext } from "./lib/guestContext";
import { InsightsLocked } from "./components/insights/InsightsLocked";
import { GuestBanner } from "./components/auth/GuestBanner";
import { ImportCard } from "./components/auth/ImportCard";
import { setSessionEndedHandler } from "./api/client";
import OpeningNote from "./components/auth/OpeningNote";
import Colophon from "./components/Colophon";
import IntroLine from "./components/auth/IntroLine";

type Page = "add" | "list" | "dashboard";

export default function App() {
  const [page, setPage] = useState<Page>("add");
  const { user, loading, refetch } = useCurrentUser();
  const [checkedOnce, setCheckedOnce] = useState(false);
  const [sessionEnded, setSessionEnded] = useState(false);
  const [recordsOpened, setRecordsOpened] = useState(false);

  // Records stay on the page once opened, so coming back to them is instant
  useEffect(() => {
    if (page === "list") {
      setRecordsOpened(true);
    }
  }, [page]);

  useEffect(() => {
    if (loading === false) {
      setCheckedOnce(true);
    }
  }, [loading]);

  // If the first check takes more than 3 seconds, the server is probably asleep
  const [serverWaking, setServerWaking] = useState(false);

  useEffect(() => {
    if (checkedOnce) {
      return;
    }

    const timer = setTimeout(() => {
      setServerWaking(true);
    }, 3000);

    return () => {
      clearTimeout(timer);
    };
  }, [checkedOnce]);

  const signedIn = user !== null;

  // While someone is signed in, a refused request means the session ended.
  // The app asks the server again, and the sign in card takes over
  useEffect(() => {
    if (signedIn === false) {
      return;
    }

    setSessionEndedHandler(() => {
      setSessionEnded(true);
      refetch();
    });

    return () => {
      setSessionEndedHandler(null);
    };
  }, [signedIn, refetch]);

  // A fresh sign in clears the note
  useEffect(() => {
    if (signedIn) {
      setSessionEnded(false);
    }
  }, [signedIn]);

  const [guestMode, setGuestMode] = useState(isGuestMode());
  const isGuest = user === null && guestMode;
  const [guestCount, setGuestCount] = useState(countGuestEntries());
  const [fromGuest, setFromGuest] = useState(false);
  const [importSkipped, setImportSkipped] = useState(false);
  const [importedCount, setImportedCount] = useState(0);

  useEffect(() => {
    if (user !== null) {
      stopGuestMode();
      setGuestMode(false);
      setFromGuest(false);
    } else {
      setImportSkipped(false);
    }
  }, [user]);


  function tryAsGuest() {
    startGuestMode();
    setGuestMode(true);
  }

  
  function leaveGuest() {
    stopGuestMode();
    setGuestMode(false);
    setFromGuest(true);
    setGuestCount(countGuestEntries());
  }

  function cancelSignIn() {
    setFromGuest(false);
    startGuestMode();
    setGuestMode(true);
  }

  function finishImport(imported: boolean) {
    if (imported) {
      setImportedCount(guestCount);
      setPage("list");
    }
    setGuestCount(0);
  }

  let notice: string | undefined = undefined;
  if (sessionEnded) {
    notice = "Your session has expired. Please sign in again to continue.";
  }

  // What goes under the masthead depends on whether someone is signed in
  let body = null;

  let waitingWord = "entries";
  if (guestCount === 1) {
    waitingWord = "entry";
  }

  let importedWord = "entries were";
  if (importedCount === 1) {
    importedWord = "entry was";
  }

  if (loading && checkedOnce === false && guestMode === false) {
    if (serverWaking) {
      body = (
        <p className="auth-note">
          This is taking longer than usual.{" "}
          <button type="button" className="guest-link" onClick={tryAsGuest}>
            Try it without an account
          </button>
        </p>
      );
    } else {
      body = <OpeningNote />;
    }
  } else if (user === null && guestMode === false) {
    if (fromGuest) {
      body = <SignInCard onTryGuest={tryAsGuest} onCancel={cancelSignIn} notice={notice} />;
    } else {
      body = (
        <>
          <IntroLine />
          <SignInCard onTryGuest={tryAsGuest} notice={notice} />
        </>
      );
    }
  } else if (user !== null && guestCount > 0 && importSkipped === false) {
    body = (
      <ImportCard
        count={guestCount}
        onDone={finishImport}
        onLater={() => setImportSkipped(true)}
      />
    );
  } else {
    body = (
      <div>
        {isGuest && <GuestBanner onSignIn={leaveGuest} showSignIn={page !== "dashboard"} />}
        {user !== null && guestCount > 0 && importSkipped && (
          <p className="import-reminder">
            {guestCount} guest {waitingWord} waiting in this browser.{" "}
            <button type="button" className="guest-link" onClick={() => setImportSkipped(false)}>
              Add them to your account
            </button>
          </p>
        )}

        {user !== null && importedCount > 0 && (
          <div className="import-notice">
            <p>
              {importedCount} guest {importedWord} added to your account. Read its job posting to get more insights. Open the entry below and press <span className="import-highlight">read posting</span>.
            </p>
            <button type="button" className="guest-link" onClick={() => setImportedCount(0)}>
              Got it
            </button>
          </div>
        )}

        <nav className="nav-tabs">
          <a className={page === "add" ? "active" : ""} onClick={() => setPage("add")}>new entry</a>
          <a className={page === "list" ? "active" : ""} onClick={() => setPage("list")}>records</a>
          <a className={page === "dashboard" ? "active" : ""} onClick={() => setPage("dashboard")}>insights</a>
        </nav>

        <div hidden={page !== "add"}>
          <AddApplication />
        </div>
        {recordsOpened && (
          <div hidden={page !== "list"}>
            <ApplicationsList visible={page === "list"} onAdd={() => setPage("add")} />
          </div>
        )}
        {page === "dashboard" && isGuest && <InsightsLocked onSignIn={leaveGuest} />}
        {page === "dashboard" && isGuest === false && <Dashboard />}
      </div>
    );
  }

  return (
    <GuestContext.Provider value={isGuest}>
      <div className="sheet">
        {user !== null && <AccountBar email={user.email} />}
          <div className="masthead">
            <div className="masthead-title">
              <img className="masthead-logo" src="/favicon-512.png?v=2" alt="" width="56" height="56" />
              <div>
                <h1>The Job Journal</h1>
                <p className="tagline">One application at a time.</p>
              </div>
            </div>

            <svg
              className="masthead-art"
              aria-hidden="true"
              width="200"
              height="120"
              viewBox="0 0 200 120"
            >
              <path className="art-page" d="M28 34 L102 42 L102 104 L28 96 Z" />
              <path className="art-page" d="M102 42 L176 34 L176 96 L102 104 Z" />
              <path
                className="art-lines"
                d="M66 54 L90 57 M66 66 L90 69 M40 76 L90 81 M114 57 L164 52 M114 69 L164 64 M114 81 L164 76"
              />
              <path className="art-ribbon" d="M46 34.5 L46 66 L53 60 L60 66 L60 36.5 Z" />
              <g transform="rotate(32 150 40)">
                <rect className="art-pen" x="144" y="2" width="10" height="56" rx="2" />
                <path d="M144 58 L149 72 L154 58" />
              </g>
            </svg>
          </div>

          {body}
          <Colophon />
      </div>
    </GuestContext.Provider>
  )
  
}