import { useState } from "react";

type InsightsLockedProps = {
  onSignIn: () => void;
};

// Widths are percentages of the redaction bars in each section
const SAMPLE_SECTIONS = [
  { label: "Employer responses", bars: [42, 24] },
  { label: "Requirements at a glance", bars: [64, 38] },
  { label: "Where applications have been", bars: [78, 52, 30] },
];

export function InsightsLocked({ onSignIn }: InsightsLockedProps) {
  // Starts true so the stamp shakes when the page opens
  const [shaking, setShaking] = useState(true);

  let sealClass = "locked-seal";
  if (shaking) {
    sealClass = "locked-seal shaking";
  }

  return (
    <div className="insights-locked">
      <div className="locked-redacted" aria-hidden="true">
        {SAMPLE_SECTIONS.map((section) => (
          <div key={section.label} className="redacted-section">
            <p className="locked-preview-label">{section.label}</p>
            {section.bars.map((width, index) => (
              <span key={index} className="redacted-bar" style={{ width: `${width}%` }}></span>
            ))}
          </div>
        ))}
      </div>

      <div className="locked-note">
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
          <path d="M25 29 V24 a7 7 0 0 1 14 0 V29" fill="none" stroke="currentColor" strokeWidth="3" />
        </svg>

        <h2>Insights are for the signed-in.</h2>
        <p>
          This page is built from your logged applications: which employers
          replied, what they keep asking for, and a weekly summary. Sign in to
          see it.
        </p>
        <button type="button" className="file-btn" onClick={onSignIn}>
          Sign in
        </button>
      </div>
    </div>
  );
}