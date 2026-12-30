import type { Application } from "../../api"
import { shortDate } from "../../lib/dates"
import { platformColor } from "../../lib/platform"
import { STAGES, stageClass } from "../../lib/stages"
import DetailsRow from "./DetailsRow"
import Logbook from "./Logbook"
import ReadPosting from "./ReadPosting"

type Props = {
  app: Application;
  isExpanded: boolean;
  onToggle: () => void;
  onStageChange: (stage: string) => void;
  onDateChange: (value: string) => void;
  onDelete: () => void;
  // Called when something inside changed that the list needs to load again
  onChanged: () => void;
};

export default function ApplicationRow({
  app,
  isExpanded,
  onToggle,
  onStageChange,
  onDateChange,
  onDelete,
  onChanged,
}: Props) {
  let toggleSymbol = "+";
  if (isExpanded) {
    toggleSymbol = "−";
  }

  return (
    <div>
      <div className="ledger-row">
        <div className={`tab ${stageClass(app.currentStage)}`} />

        <span
          onClick={onToggle}
          style={{
            cursor: "pointer",
            fontFamily: "IBM Plex Mono, monospace",
            color: "var(--pine)",
            width: 14,
            flexShrink: 0,
          }}
        >
          {toggleSymbol}
        </span>

        <div
          className="ledger-company"
          title={app.company}
          onClick={onToggle}
          style={{ cursor: "pointer" }}
        >
          {app.company}
        </div>

        <div
          className="ledger-role"
          title={app.role}
          onClick={onToggle}
          style={{ cursor: "pointer" }}
        >
          {app.role}
        </div>

        <div className="ledger-platform">
          {app.platform && (
            <span>
              <span className="platform-dot" style={{ backgroundColor: platformColor(app.platform) }} />
              {app.platform}
            </span>
          )}
          {!app.platform && <span style={{ color: "var(--ink-soft)" }}>not set</span>}
        </div>

        <div className="ledger-type">
          {app.jobType && <span className="type-tag">{app.jobType}</span>}
        </div>

        <div className="ledger-date">{shortDate(app.dateApplied)}</div>

        <select
          className="stage-select"
          value={app.currentStage}
          onChange={(e) => onStageChange(e.target.value)}
        >
          {STAGES.map((stage) => (
            <option key={stage} value={stage}>{stage}</option>
          ))}
        </select>

        <button
          className="link-button danger"
          onClick={onDelete}
          aria-label={`Delete ${app.company} application`}
        >
          del
        </button>
      </div>

      {isExpanded && (
        <div className="unfold">
          <div>
            <div
              style={{
                background: "var(--paper-raised)",
                border: "1px solid var(--rule)",
                borderTop: "none",
                padding: "20px 22px 22px",
                fontSize: 14,
                lineHeight: 1.6,
              }}
            >
              <DetailsRow app={app} onDateChange={onDateChange} onChanged={onChanged} />
              <ReadPosting app={app} onChanged={onChanged} />
              <Logbook applicationId={app.id} currentStage={app.currentStage} onChanged={onChanged} />

              <div style={{ whiteSpace: "pre-wrap", maxHeight: 300, overflow: "auto" }}>
                {app.jobDescription}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}