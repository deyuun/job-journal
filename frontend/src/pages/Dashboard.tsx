import { useEffect, useState } from "react"
import { type DashboardData, getDashboard, getResponses, getSummary, Period, ResponsesData, updateStage, WeekFacts, WeeklySummary, writeSummary } from "../api"
import { stageClass, STAGES } from "../lib/stages";
import StageStrip from "../components/insights/StageStrip";
import Funnel from "../components/insights/Funnel";
import TopSkills from "../components/insights/TopSkills";
import RequirementStamps from "../components/insights/RequirementStamps";
import QuietList from "../components/insights/QuietList";
import ResponseSquares from "../components/insights/ResponseSquares";

export default function Dashboard(){
  const [data, setData] = useState<DashboardData | null>(null);

  async function load() {
      const result = await getDashboard();
      setData(result);
    }
  
  useEffect(() => {
    load();
  }, [])

  async function handleWriteSummary() {
    setSummaryBusy(true);
    setSummaryError("");
    setSummaryUnchanged(false);

    try {
      const result = await writeSummary();
      setSummary(result);
      setSummaryUnchanged(result.cached);
    } catch {
      setSummaryError("Couldn't write the summary. Try again in a minute.");
    }

    setSummaryBusy(false);
  }

  function toggleFacts() {
    if (factsOpen) {
      setFactsOpen(false);
    } else {
      setFactsOpen(true);
    }
  }

  // The weekly summary. null means it hasn't loaded yet
  const [summary, setSummary] = useState<WeeklySummary | null>(null);
  const [summaryBusy, setSummaryBusy] = useState(false);
  const [summaryError, setSummaryError] = useState("");
  const [summaryUnchanged, setSummaryUnchanged] = useState(false);
  const [factsOpen, setFactsOpen] = useState(false);

  // On load this only asks for the saved summary. It never calls the AI
  useEffect(() => {
    async function loadSummary() {
      try {
        const saved = await getSummary();
        setSummary(saved);
      } catch {
        // Having no summary to show is fine
      }
    }
    loadSummary();
  }, [])

  if (!data) {
    return <p style={{color: "var(--ink-soft)"}}>Loading...</p>;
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
  if (summaryBusy) {
    summaryButton = "writing...";
  }

  let factsSymbol = "+";
  if (factsOpen) {
    factsSymbol = "-";
  }

  return (
    <div>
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
            onClick={handleWriteSummary}
            disabled={summaryBusy}
          >
            {summaryButton}
          </button>

          {summaryTime !== "" && <p className="summary-meta">Written {summaryTime}</p>}
          {summaryUnchanged && (
            <p className="summary-meta">Nothing has changed since then, so this is the same summary.</p>
          )}
          {summaryError !== "" && (
            <p style={{ color: "var(--rust)", fontSize: 12, margin: "8px 0 0" }}>{summaryError}</p>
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
      <StageStrip currentStanding={data.currentStanding} />
      <Funnel funnel={data.funnel} />
      <ResponseSquares />
      <RequirementStamps degrees={data.degrees} yearsAsked={data.yearsAsked} unreadPostings={data.unreadPostings}/>
      <TopSkills topSkills={data.topSkills} />
      <QuietList stalled={data.stalled} onChanged={load}/>
      
    </div>
  )
}
// feat(frontend): restyle standing page with strip, add stalled list count days
// - right now a strip of big numbers. Stages are shown in pipeline order, and counts are turned into numbers
// - the stalled list now says how many it has been since each application's last change, longest quiet first
// - put the page on a lightly veiled sheet