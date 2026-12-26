import { useEffect, useState } from "react"
import { requestCode, signInWithCode } from "../../api"
import CodeBoxes from "./CodeBoxes"

// How long to wait before another code can be asked for, in seconds
const RESEND_WAIT = 30;

type SignInCardProps = {
  onTryGuest: () => void;
  onCancel?: () => void;
};

export default function SignInCard({ onTryGuest, onCancel }: SignInCardProps) {
  // "email" asks for the address, "code" asks for the six digits
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);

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
    setError("");

    const result = await signInWithCode(email, digits);

    setBusy(false);

    if (!result.ok) {
      setError(result.error);
      setCode("");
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

    return (
      <div className="intake auth-card">
        <p className="section-label">Sign the register</p>
        <p className="auth-note">No password to remember. We'll email you a 6-digit code.</p>

        <form onSubmit={handleEmailSubmit}>
          <div className="field" style={{ marginBottom: 22 }}>
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder="you@example.com"
              aria-label="Email"
            />
          </div>

          {error !== "" && <p className="auth-error">{error}</p>}

          <button className="file-btn auth-submit" type="submit" disabled={busy}>
            {sendLabel}
          </button>
        </form>
        
        {onCancel === undefined && (
          <div className="auth-guest">
            <p className="auth-or"><span>or</span></p>
            <button type="button" className="auth-guest-btn" onClick={onTryGuest} disabled={busy}>
              Try it without an account
            </button>
            <p className="auth-guest-note">
              File up to 5 entries in this browser. Sign in any time to keep them.
            </p>
          </div>
        )}

        {onCancel !== undefined && (
          <div className="auth-guest">
            <p className="auth-or"><span>or</span></p>
            <button type="button" className="auth-guest-btn" onClick={onCancel} disabled={busy}>
              Cancel, back to my guest entries
            </button>
          </div>
        )}
      </div>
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
    devHint = "Development: the code is printed in the backend terminal.";
  }

  return (
    <div className="intake auth-card">
      <p className="section-label">Check your inbox</p>
      <p className="auth-note">
        We sent a 6-digit code to <span className="auth-email">{email}</span>. It lasts 5 minutes.
      </p>

      <CodeBoxes value={code} onChange={handleCodeChange} disabled={busy} />

      {devHint !== "" && <p className="auth-hint">{devHint}</p>}
      {error !== "" && <p className="auth-error">{error}</p>}

      <div className="auth-links">
        <button className="link-button" onClick={sendCode} disabled={resendDisabled}>
          {resendLabel}
        </button>
        <button className="link-button" onClick={changeEmail}>
          use a different email
        </button>
        {onCancel !== undefined && (
          <button className="link-button" onClick={onCancel}>
            cancel
          </button>
        )}
      </div>
    </div>
  );
}