import { useState } from "react";

type InsightsLockedProps = {
  onSignIn: () => void;
};

const SAMPLE_SKILLS = ["React", "Node.js", "SQL", "TypeScript", "2+ yrs"];

const SAMPLE_FUNNEL = [
  { label: "Applied", width: 100 },
  { label: "Screen", width: 62 },
  { label: "Interview", width: 34 },
  { label: "Offer", width: 14 },
];

export function InsightsLocked({ onSignIn }: InsightsLockedProps) {
  const [shaking, setShaking] = useState(true);

  let sealClass = "locked-seal";
  if (shaking) {
    sealClass = "locked-seal shaking";
  }

  const squares = [];
  for (let i = 0; i < 12; i++) {
    let className = "sample-square";
    if (i < 5) {
      className = "sample-square filled";
    }
    squares.push(<span key={i} className={className}></span>);
  }

  return (
    <div className="insights-locked">
      <div className="locked-preview" aria-hidden="true">
        <p className="locked-preview-label">Employer responses</p>
        <div className="locked-squares">{squares}</div>

        <p className="locked-preview-label">Requirements at a glance</p>
        <div className="locked-chips">
          {SAMPLE_SKILLS.map((name) => (
            <span key={name} className="locked-chip">{name}</span>
          ))}
        </div>

        <p className="locked-preview-label">Where applications have been</p>
        {SAMPLE_FUNNEL.map((row) => (
          <div key={row.label} className="locked-bar-row">
            <span className="locked-bar-label">{row.label}</span>
            <span className="locked-bar" style={{ width: `${row.width}%` }}></span>
          </div>
        ))}
      </div>

      <div className="locked-panel">
        <svg
          className={sealClass}
          onMouseEnter={() => setShaking(true)}
          onAnimationEnd={() => setShaking(false)}
          viewBox="0 0 64 64"
          aria-hidden="true"
        >
          <circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="24" fill="none" stroke="currentColor" strokeWidth="1" />
          <rect x="21" y="29" width="22" height="16" rx="2" fill="currentColor" />
          <path
            d="M25 29 V24 a7 7 0 0 1 14 0 V29"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
          />
        </svg>

        <h2>Insights unlock when you sign in</h2>
        <p className="locked-text">
          They read your applications to show who replied, what employers ask for,
          and a short weekly summary. Anything you log here comes with you.
        </p>

        <button type="button" className="file-btn" onClick={onSignIn}>
          Sign in to unlock
        </button>
        <p className="locked-small">Everything you filed as a guest comes with you.</p>
      </div>
    </div>
  );
}