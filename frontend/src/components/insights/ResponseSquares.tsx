import type { Period } from "../../api"
import { useResponses } from "../../hooks/useResponses"

type ReplyItem = {name: string; total: number; responded: number};

// The most squares in one row. A bigger group is drawn as 10 squares, so 85
// responses out of 100 fills 9 of them
const MAX_SQUARES = 15;

const PERIODS: {key: Period; label: string}[] = [
  {key: "month", label: "last 30 days"},
  {key: "quarter", label: "last 3 months"},
  {key: "all", label: "all time"},
]

// One entry per square: true = filled (responded), false = empty
function buildSquares(responded: number, total: number): boolean[] {
  let squareCount = total;
  let filledCount = responded;

  if (total > MAX_SQUARES) {
    squareCount = MAX_SQUARES;
    filledCount = Math.round((responded / total) * MAX_SQUARES);

    // Rounding can't hide the only response, or make it look like everyone responded
    if (responded > 0 && filledCount === 0) {
      filledCount = 1;
    }
    if (responded < total && filledCount === MAX_SQUARES) {
      filledCount = MAX_SQUARES - 1;
    }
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

// One row: the name, its squares, and the count in words
function squareRow(item: ReplyItem) {
  const squares = buildSquares(item.responded, item.total);

  return (
    <div className="square-row" key={item.name}>
      <span className="square-name">{item.name}</span>
      <div className="squares" role="img" aria-label={`${item.name}: ${item.responded} of ${item.total} responded`}>
        {squares.map((isFilled, index) => {
          let squareClass = "square";
          if (isFilled) {
            squareClass = "square filled";
          }
          return <span className={squareClass} key={index} />;
        })}
      </div>
      <span className="square-count">{item.responded} of {item.total} responded</span>
    </div>
  )
}

export default function ResponseSquares() {
  // Which period the Employer responses section covers, and its number
  const { period, setPeriod, responses } = useResponses();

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

  let showResponses = false;
  if (platformReplies.length > 0 || jobTypeReplies.length > 0 || period !== "all") {
    showResponses = true;
  }

  if (!showResponses) {
    return null;
  }

  return (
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
        More green means more responses. The exact numbers are on the right.
      </p>
      <p className="square-legend">
        <span className="square filled" /> <span>responded</span>
        <span className="square" /> <span>no response yet</span>
      </p>

      {platformReplies.length === 0 && jobTypeReplies.length === 0 && (
        <p className="summary-empty">
          No applications with a platform or job type were filed in this period.
        </p>
      )}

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
  )
}