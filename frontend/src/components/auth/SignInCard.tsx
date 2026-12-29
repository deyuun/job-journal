import { useEffect, useState } from "react"
import { requestCode, signInWithCode } from "../../api"
import CodeBoxes from "./CodeBoxes"
import TypedLine from "./TypedLine";

// How long to wait before another code can be asked for, in seconds
const RESEND_WAIT = 30;

type SignInCardProps = {
  onTryGuest: () => void;
  onCancel?: () => void;
  notice?: string;
};

export default function SignInCard({ onTryGuest, onCancel, notice }: SignInCardProps)  {
  // "email" asks for the address, "code" asks for the six digits
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [checking, setChecking] = useState(false);

  const todayLabel = new Date().toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  // Counts the wait down, one second at a time
  useEffect(() => {
    if (secondsLeft === 0) {
      return;
    }

    const timer = setTimeout(() => {
      setSecondsLeft(secondsLeft - 1);
    }, 1000);

    return () => {
      clearTimeout(timer);
    };
  }, [secondsLeft]);

  async function sendCode() {
    const address = email.trim().toLowerCase();

    if (!address.includes("@") || !address.includes(".")) {
      setError("Enter your full email address.");
      return;
    }

    setBusy(true);
    setError("");

    const result = await requestCode(address);

    setBusy(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setEmail(address);
    setCode("");
    setStep("code");
    setSecondsLeft(RESEND_WAIT);
  }

  function handleEmailSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    sendCode();
  }

  async function verify(digits: string) {
    setBusy(true);
    setChecking(true);
    setError("");

    const result = await signInWithCode(email, digits);

    

    if (!result.ok) {
      setError(result.error);
      setCode("");
      setBusy(false);
      setChecking(false);
      return;
    }

    // Nothing else to do. The page notices the new session by itself
  }

  function handleCodeChange(digits: string) {
    setCode(digits);

    // Sign in as soon as all six digits are in
    if (digits.length === 6 && !busy) {
      verify(digits);
    }
  }

  function changeEmail() {
    setStep("email");
    setCode("");
    setError("");
    setSecondsLeft(0);
  }

  if (step === "email") {
    let sendLabel = "Send my code";
    if (busy) {
      sendLabel = "Sending...";
    }
    
    // The line under the card changes wording when the person came from guest mode
    let guestQuestion = "Just looking?";
    let guestLabel = "Try it without an account";
    let guestAction = onTryGuest;
    if (onCancel !== undefined) {
      guestQuestion = "Changed your mind?";
      guestLabel = "Back to my guest entries";
      guestAction = onCancel;
    }

    return (
      <>
        <div className="intake auth-card">
          <div className="register-head">
            <span>Account</span>
            <span>{todayLabel}</span>
          </div>

          <h2 className="register-title">Sign in</h2>
          {notice !== undefined && <p className="auth-notice">{notice}</p>}
          <p className="auth-note">No password to remember. We'll email you a 6-digit code.</p>

          <form onSubmit={handleEmailSubmit}>
            <div className="field">
              <label>Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder="name@example.com"
                aria-label="Email"
              />
            </div>

            {error !== "" && <p className="auth-error">{error}</p>}

            <div className="register-actions">
              <button className="file-btn" type="submit" disabled={busy}>
                {sendLabel}
              </button>
            </div>
          </form>
        </div>

        <p className="guest-line">
          {guestQuestion}{" "}
          <button type="button" className="guest-link" onClick={guestAction} disabled={busy}>
            {guestLabel}
          </button>
        </p>
      </>
    );
  }

  let resendLabel = "send a new code";
  if (secondsLeft > 0) {
    resendLabel = `send a new code in ${secondsLeft}s`;
  }

  let resendDisabled = false;
  if (busy || secondsLeft > 0) {
    resendDisabled = true;
  }

  // In development the code is printed in the backend terminal
  let devHint = "";
  if (import.meta.env.DEV) {
    devHint = "Development: the code is printed in the backend terminal";
  }

  return (
    <div className="intake auth-card">
      <div className="register-head">
        <span>Account</span>
        <span>{todayLabel}</span>
      </div>

      <h2 className="register-title">Check your inbox</h2>
      <p className="auth-note">
        We sent a 6-digit code to <span className="auth-email">{email}</span>. It lasts 5 minutes.
      </p>

      <CodeBoxes value={code} onChange={handleCodeChange} disabled={busy} />
      {checking && (
        <p className="auth-hint" role="status">
          <TypedLine text="Checking your code..." />
        </p>
      )}

      {devHint !== "" && <p className="auth-hint">{devHint}</p>}
      {error !== "" && <p className="auth-error">{error}</p>}

      <div className="register-stub">
        <button type="button" className="stub-link" onClick={sendCode} disabled={resendDisabled}>
          {resendLabel}
        </button>
        <button type="button" className="stub-link" onClick={changeEmail} disabled={busy}>
          use a different email
        </button>
        {onCancel !== undefined && (
          <button type="button" className="stub-link" onClick={onCancel} disabled={busy}>
            cancel
          </button>
        )}
      </div>
    </div>
  );
}