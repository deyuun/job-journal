import { useEffect, useState } from "react"
import { type DashboardData, getDashboard, updateStage } from "../api"

const STAGES = ["applied", "screen", "assessment", "interview", "final", "offer", "rejected", "ghosted"]

const DEGREE_ROWS = [
  {key: "required", label: "Degree required"},
  {key: "preferred", label: "Degree preferred"},
  {key: "none", label: "No degree mentioned"},
];

const YEAR_ROWS = ["0-1 years", "2 years", "3+ years", "not stated"];

type ReplyItem = {name: string; total: number; responded: number};

const MAX_SQUARES = 20;

// One entry per square: true = responded, false = no response yet.
// The responded ones come first.
function buildSquares(responded: number, total: number): boolean[] {
  const squares: boolean[] = [];

  let shown = total;
  if (total > MAX_SQUARES) {
    shown = MAX_SQUARES;
  }

  for (let i = 0; i < shown; i++) {
    if (i < responded) {
      squares.push(true);
    } else {
      squares.push(false);
    }
  }

  return squares;
}

// One row: the name. a square per application, and the count in words
function squareRow(item: ReplyItem) {
  const squares = buildSquares(item.responded, item.total);
  const hidden = item.total - squares.length;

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
        {hidden > 0 && <span className="square-more">+{hidden}</span>}
      </div>
      <span className="square-count">{item.responded} responded</span>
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

// How full a bar is the share of applications that responded
function replyWidth(responded: number, total: number): string {
  if (total === 0) {
    return "0%";
  }
  return `${(responded / total) * 100}%`;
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

  function toggleQuiet() {
    if (quietOpen) {
      setQuietOpen(false);
    } else {
      setQuietOpen(true);
    }
  }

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
  for (const item of data.repliesByPlatform) {
    platformReplies.push({
      name: item.platform,
      total: Number(item.total),
      responded: Number(item.responded),
    })
  }

  const jobTypeReplies: ReplyItem[] = [];
  for (const item of data.repliesByJobType) {
    jobTypeReplies.push({
      name: item.job_type,
      total: Number(item.total),
      responded: Number(item.responded),
    })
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

  return (
    <div>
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
      {(platformReplies.length > 0 || jobTypeReplies.length > 0) && (
        <section style={{marginTop: 36}}>
          <p className="section-label">Employer responses</p>
          <p className="insight-note">
            Shows applications that received a response. Ghosted applications still count if a response came first. Applications without a platform or job type are excluded.
          </p>
          <p className="square-legend">
            <span className="square filled" /> <span>responded</span>
            <span className="square" /> <span>no response yet</span>
          </p>

          {platformReplies.length > 0 && (
            <div>
              <p className="sub-label">By platform</p>
              {platformReplies.map((item) => squareRow(item))}
            </div>
          )}

          {jobTypeReplies.length > 0 && (
            <div>
              <p className="sub-label">By job type</p>
              {jobTypeReplies.map((item) => squareRow(item))}
            </div>
          )}
        </section>
      )}
      {readTotal > 0 && (
        <section style={{marginTop: 36}}>
          <p className="section-label">Requirements at a glance</p>
          <p className="insight-note">
            The AI reads these from each posting, so check one against its posting before you trust it.{unreadText}
          </p>

          <p className="sub-label">Degree</p>
          {degreeRows.map((item) => (
            <div className="skill-line" key={item.label}>
              <div className="skill-head">
                <span>{item.label}</span>
                <span className="count">{item.count} of {readTotal}</span>
              </div>
              <div className="skill-track">
                <div className="skill-fill" style={{ width: replyWidth(item.count, readTotal) }} />
              </div>
            </div>
          ))}

          <p className="sub-label">Years of experience asked</p>
          {yearRows.map((item) => (
            <div className="skill-line" key={item.label}>
              <div className="skill-head">
                <span>{item.label}</span>
                <span className="count">{item.count} of {readTotal}</span>
              </div>
              <div className="skill-track">
                <div className="skill-fill" style={{ width: replyWidth(item.count, readTotal) }} />
              </div>
            </div>
          ))}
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