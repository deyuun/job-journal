import { useState } from "react";
import type { WeekFacts } from "../../api";
import { useSummary } from "../../hooks/useSummary";

export default function ThisWeek() {
  // The weekly summary. null means it hasn't loaded yet
  const { summary, busy, error, unchanged, write } = useSummary();

  // On load this only asks for the saved summary. It never calls the AI
  const [factsOpen, setFactsOpen] = useState(false);

  function toggleFacts() {
    if (factsOpen) {
      setFactsOpen(false);
    } else {
      setFactsOpen(true);
    }
  }

  let summaryText = "";
  let summaryTime = "";
  let facts: WeekFacts | null = null;
  if (summary !== null) {
    if (summary.summary !== null) {
      summaryText = summary.summary;
    }
    if (summary.writtenAt !== null) {
      summaryTime = new Date(summary.writtenAt).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });
    }
    facts = summary.facts;
  }

  let summaryButton = "review your week";
  if (summaryText !== "") {
    summaryButton = "rewrite summary";
  }
  if (busy) {
    summaryButton = "writing...";
  }

  let factsSymbol = "+";
  if (factsOpen) {
    factsSymbol = "-";
  }

  return (
    <section style={{marginBottom: 40}}>
      <p className="section-label">This week</p>
      <div className="summary-box">
        {summaryText !== "" && <p className="summary-text">{summaryText}</p>}
        {summaryText === "" && (
          <p className="summary-empty">
            Nothing written yet. The last 7 days, put into a few sentences.
          </p>
        )}

      <button
        className="quiet-action"
        onClick={write}
        disabled={busy}
      >
        {summaryButton}
      </button>

      {summaryTime !== "" && <p className="summary-meta">Written {summaryTime}</p>}
      {unchanged && (
        <p className="summary-meta">Nothing has changed since then, so this is the same summary.</p>
      )}
      {error !== "" && (
        <p style={{ color: "var(--rust)", fontSize: 12, margin: "8px 0 0" }}>{error}</p>
      )}

      {facts !== null && (
        <div style={{marginTop: 14}}>
          <div className="quiet-head" onClick={toggleFacts}>
            <span className="month-toggle" style={{color: 'var(--pine)'}}>{factsSymbol}</span>
            <span className="quiet-title">The facts behind it</span>
          </div>

        {factsOpen && (
          <div className="facts-list">
            <p className="facts-title">Filed ({facts.filed.length})</p>
              {facts.filed.map((item, index) => (
                <p key={index}>{item.company}, {item.role}</p>
              ))}

              <p className="facts-title">Moved ({facts.stageChanges.length})</p>
              {facts.stageChanges.map((item, index) => (
                <p key={index}>{item.company}: {item.stage}, {item.date}</p>
              ))}

              <p className="facts-title">Notes ({facts.notes.length})</p>
              {facts.notes.map((item, index) => (
                <p key={index}>{item.company}, {item.date}: {item.text}</p>
              ))}

              <p className="facts-title">
                Gone quiet past 30 days: {facts.quietCount} of {facts.totalApplications} applications
              </p>
          </div>
        )}
        </div>
      )}
      </div>
    </section>
  )
}