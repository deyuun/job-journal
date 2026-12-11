import { useEffect, useState } from "react"
import { type DashboardData, getDashboard, getResponses, getSummary, Period, ResponsesData, updateStage, WeekFacts, WeeklySummary, writeSummary } from "../api"

const STAGES = ["applied", "screen", "assessment", "interview", "final", "offer", "rejected", "ghosted"]

const DEGREE_ROWS = [
  {key: "required", label: "required"},
  {key: "preferred", label: "preferred"},
  {key: "none", label: "not mentioned"},
];

const YEAR_ROWS = ["0-1 years", "2 years", "3+ years", "not stated"];

type ReplyItem = {name: string; total: number; responded: number};

const MAX_SQUARES = 20;

const PERIODS: {key: Period; label: string}[] = [
  {key: "month", label: "last 30 days"},
  {key: "quarter", label: "last 3 months"},
  {key: "all", label: "all time"},
]

// One entry per square: true = filled (responded), false = empty.
// unit is how many applications one square stands for.
function buildSquares(responded: number, total: number, unit: number): boolean[] {
  const squareCount = Math.ceil(total / unit);

  let filledCount = Math.round(responded / unit);
  // Any group that has a response shows atleast one filled square
  if (responded > 0 && filledCount === 0) {
    filledCount = 1;
  }
  if (filledCount > squareCount) {
    filledCount = squareCount;
  }
  
  const squares: boolean[] = [];
  for (let i = 0; i < squareCount; i++) {
    if (i < filledCount) {
      squares.push(true);
    } else {
      squares.push(false);
    }
  }
  return squares;
}

// One row: the name. a square per application, and the count in words
function squareRow(item: ReplyItem, unit: number) {
  const squares = buildSquares(item.responded, item.total, unit);

  return (
    <div className="square-row" key={item.name}>
      <span className="square-name">{item.name}</span>
      <div className="squares" role="img" aria-label={`${item.name}: ${item.responded} responded out of ${item.total} sent`}>
        {squares.map((isFilled, index) => {
          let squareClass = "square";
          if (isFilled) {
            squareClass = "square filled";
          }
          return <span className={squareClass} key={index} />;
        })}
      </div>
      <span className="square-count">{item.responded} responded, {item.total} sent</span>
    </div>
  )
}

// This has the same colors from open cases
function stageClass(stage: string) {
  if (["interview", "final", "offer"].includes(stage)) {
    return "moving";
  }
  if (["rejected", "ghosted"].includes(stage)) {
    return "stalled";
  }
  return "waiting";
}
export default function Dashboard(){
  const [data, setData] = useState<DashboardData | null>(null);

  const [quietOpen, setQuietOpen] = useState(false);
  const [quietError, setQuietError] = useState("")

  async function load() {
      const result = await getDashboard();
      setData(result);
    }
  
  useEffect(() => {
    load();
  }, [])

  async function handleMarkGhosted(id: number) {
    try {
      await updateStage(id, "ghosted");
    } catch {
      setQuietError("Couldn't mark as ghosted.");
      return
    }

    setQuietError("");
    load();
  }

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

  function toggleQuiet() {
    if (quietOpen) {
      setQuietOpen(false);
    } else {
      setQuietOpen(true);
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

  // Which period the Employer responses section covers, and its number
  const [period, setPeriod] = useState<Period>("all");
  const [responses, setResponses] = useState<ResponsesData | null>(null);

  // Loads again every time the period changes. "cancelled" stops a slow
  // answer for an old period from replacing a newer one.
  useEffect(() => {
    let cancelled = false;

    async function loadResponses() {
      try {
        const result = await getResponses(period);
        if (!cancelled) {
          setResponses(result);
        }
      } catch {
        // The section stays as it was.
      }
    }

    loadResponses();

    return () => {
      cancelled = true;
    };
  }, [period])

  if (!data) {
    return <p style={{color: "var(--ink-soft)"}}>Loading...</p>;
  }

  // The database sends the stages in any order (yours came back alphabetical),
  // so these loops put them in the same order as the pipeline.
  // The counts arrive as text from Postgres, so Number() turns them into numbers.
  const rightNow: { stage: string; count: number}[] = [];
  for (const stage of STAGES) {
    const found = data.currentStanding.find((item) => item.current_stage === stage);
    if (found) {
      rightNow.push({
        stage, count: Number(found.count)
      });
    }
  }

  const everReached: { stage: string; count: number }[] = [];
  for (const stage of STAGES) {
    const found = data.funnel.find((item) => item.stage === stage);
    if (found) {
      everReached.push({
        stage, count: Number(found.count)
      })
    }
  }

  let maxSkillCount = 1;
  for (const skill of data.topSkills) {
    if (Number(skill.count) > maxSkillCount) {
      maxSkillCount = Number(skill.count);
    }
  }

  const platformReplies: ReplyItem[] = [];
  const jobTypeReplies: ReplyItem[] = [];

  if (responses !== null) {
    for (const item of responses.repliesByPlatform) {
      platformReplies.push({
        name: item.platform,
        total: Number(item.total),
        responded: Number(item.responded),
      })
    }
  
    for (const item of responses.repliesByJobType) {
      jobTypeReplies.push({
        name: item.job_type,
        total: Number(item.total),
        responded: Number(item.responded),
      })
    }
  }

  // How many applications one square for. It stays 1 until the biggest group has more than MAX_SQUARES applications
  let biggestGroup = 0;
  for (const item of platformReplies) {
    if (item.total > biggestGroup) {
      biggestGroup = item.total;
    }
  }
  for (const item of jobTypeReplies) {
    if (item.total > biggestGroup) {
      biggestGroup = item.total;
    }
  }

  let squareUnit = 1;
  if (biggestGroup > MAX_SQUARES) {
    squareUnit = Math.ceil(biggestGroup / MAX_SQUARES);
  }

  let scaleText = "";
  if (squareUnit > 1) {
    scaleText = `one square is ${squareUnit} applications`
  }

  let showResponses = false;
  if (platformReplies.length > 0 || jobTypeReplies.length > 0 || period !== "all") {
    showResponses = true;
  }
  
  // Postings the AI has read, split by what they say about a degree
  let readTotal = 0;
  const degreeRows: {label: string; count: number}[] = [];
  for (const row of DEGREE_ROWS) {
    const found = data.degrees.find((item) => item.degree === row.key);
    let count = 0;
    if (found) {
      count = Number(found.count);
    }
    degreeRows.push({ label: row.label, count });
    readTotal = readTotal + count;
  }

  const yearRows: {label: string; count: number}[] = [];
  for (const label of YEAR_ROWS) {
    const found = data.yearsAsked.find((item) => item.bucket === label);
    let count = 0;
    if (found) {
      count = Number(found.count);
    }
    yearRows.push({ label, count });
  }

  let unreadText = "";
  if (Number(data.unreadPostings) > 0) {
    unreadText = ` ${data.unreadPostings} older applications haven't been read yet`
  }

  let quietSymbol = "+";
  if (quietOpen) {
    quietSymbol = "-";
  }

  let quietCount = `${data.stalled.length} applications`;
  if (data.stalled.length === 1) {
    quietCount = "1 application";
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
      <section>
        <p className="section-label">Right now</p>
        <div className="stage-strip">
          {rightNow.map((item) => (
            <div className="stage-box" key={item.stage}>
              <div className={`stage-bar ${stageClass(item.stage)}`}/>
              <div className="stage-number">{item.count}</div>
              <div className="stage-name">{item.stage}</div>
            </div>
          ))}
        </div>
      </section>

      <section style={{marginTop: 36}}>
        <p className="section-label">Where applications have been</p>
        {everReached.map((item) => (
          <div className="tally-line" key={item.stage}>
            <span>{item.stage}</span>
            <span>{item.count}</span>
          </div>
        ))}
      </section>
            {showResponses && (
        <section style={{marginTop: 36}}>
          <p className="section-label">Employer responses</p>

          <div className="period-picker">
            {PERIODS.map((option) => {
              let optionClass = "period-option";
              if (option.key === period) {
                optionClass = "period-option active";
              }
              return (
                <button
                  className={optionClass}
                  key={option.key}
                  aria-pressed={option.key === period}
                  onClick={() => setPeriod(option.key)}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <p className="insight-note">
            Applications filed during this period only. 
            Responded means the application moved beyond applied. Ghosted applications still count if they received a response first. 
            Applications without a platform or job type are excluded.
          </p>
          <p className="square-legend">
            <span className="square filled" /> <span>responded</span>
            <span className="square" /> <span>no response yet</span>
            {scaleText !== "" && <span>{scaleText}</span>}
          </p>

          {platformReplies.length === 0 && jobTypeReplies.length === 0 && (
            <p className="summary-empty">
              No applications with a platform or job type were filed in this period.
            </p>
          )}

          {platformReplies.length > 0 && (
            <div>
              <p className="sub-label">By platform</p>
              {platformReplies.map((item) => squareRow(item, squareUnit))}
            </div>
          )}

          {jobTypeReplies.length > 0 && (
            <div>
              <p className="sub-label">By job type</p>
              {jobTypeReplies.map((item) => squareRow(item, squareUnit))}
            </div>
          )}
        </section>
      )}
      {readTotal > 0 && (
        <section style={{marginTop: 36}}>
          <p className="section-label">Requirements at a glance</p>
          <p className="insight-note">
            {readTotal} postings read by the AI. Check one against its posting before you trust it.{unreadText}
          </p>

          <p className="sub-label">Degree</p>
          <div className="stamp-row">
            {degreeRows.map((item) => {
              let stampClass = "stamp-box";
              if (item.count === 0) {
                stampClass = "stamp-box empty";
              }
              return (
                <div className={stampClass} key={item.label}>
                  <div className="stamp-number">{item.count}</div>
                  <div className="stamp-label">{item.label}</div>
                </div>
              );
            })}
          </div>

          <p className="sub-label">Years of experience asked</p>
          <div className="stamp-row">
            {yearRows.map((item) => {
              let stampClass = "stamp-box";
              if (item.count === 0) {
                stampClass = "stamp-box empty";
              }
              return (
                <div className={stampClass} key={item.label}>
                  <div className="stamp-number">{item.count}</div>
                  <div className="stamp-label">{item.label}</div>
                </div>
              );
            })}
          </div>
        </section>
      )}
      <section style={{marginTop: 36}}>
        <p className="section-label">What keeps getting asked for</p>
        {data.topSkills.map((skill) => (
          <div className="skill-line" key={skill.requirement}>
            <div className="skill-head">
              <span>{skill.requirement}</span>
              <span className="count">{skill.count}</span>
            </div>

            <div className="skill-track">
              <div className="skill-fill" style={{ width: `${(Number(skill.count) / maxSkillCount) * 100}%` }} />
            </div>
          </div>
        ))}
      </section>
      
      {data.stalled.length > 0 && (
        <section style={{marginTop: 36}}>
          <div className="quiet-head" onClick={toggleQuiet}>
            <span className="month-toggle" style={{color: 'var(--pine)'}}>{quietSymbol}</span>
            <span className="quiet-title">Gone quiet past 30 days</span>
            <span className="month-count">{quietCount}</span>
          </div>

          {quietOpen && (
            <div className="quiet-list">
              {data.stalled.map((item) => (
                <div className="ledger-row" key={item.id}>
                  <div className="tab stalled" />
                  <div className="ledger-company">{item.company}</div>
                  <div className="ledger-role">{item.role}</div>

                  <div className="quiet-days">
                    {item.current_stage}, {Number(item.days_quiet)} days
                  </div>

                  <button className="quiet-action" onClick={() => handleMarkGhosted(item.id)}>
                    ghost
                  </button>
                </div>
              ))}

            {quietError !== "" && (
              <p style={{ color: "var(--rust)", fontSize: 12, margin: "8px 0 0"}}>{quietError}</p>
            )}
          </div>
          )}
        </section>
      )}
      
    </div>
  )
}
// feat(frontend): restyle standing page with strip, add stalled list count days
// - right now a strip of big numbers. Stages are shown in pipeline order, and counts are turned into numbers
// - the stalled list now says how many it has been since each application's last change, longest quiet first
// - put the page on a lightly veiled sheet