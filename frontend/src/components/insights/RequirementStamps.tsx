// What goes next to each number. The keys match what the backend sends
const DEGREE_LINES = [
  { key: "required", label: "required" },
  { key: "preferred", label: "preferred" },
  { key: "none", label: "not mentioned" },
];

const YEAR_LINES = [
  { key: "0-1 years", label: "up to 1 year" },
  { key: "2 years", label: "two years" },
  { key: "3+ years", label: "three years or more" },
  { key: "not stated", label: "not mentioned" },
];

type Props = {
  degrees: { degree: string; count: number }[];
  yearsAsked: { bucket: string; count: number }[];
  unreadPostings: number;
};

type Line = { key: string; label: string };

// One part of the form: a title, then a line for each answer with its number
// written on the blank
function blankLines(title: string, lines: Line[], counts: Map<string, number>) {
  return (
    <div className="blank-group">
      <p className="sub-label">{title}</p>
      {lines.map((line) => {
        const count = counts.get(line.key) ?? 0;

        let lineClass = "blank-line";
        if (count === 0) {
          lineClass = "blank-line empty";
        }

        return (
          <p className={lineClass} key={line.key}>
            <span className="blank">{count}</span> {line.label}
          </p>
        );
      })}
    </div>
  );
}

export default function RequirementStamps({degrees, yearsAsked, unreadPostings}: Props) {
  const degreeCounts = new Map<string, number>();
  // How many postings the AI has read
  let readTotal = 0;
  for (const item of degrees) {
    degreeCounts.set(item.degree, Number(item.count));
    readTotal = readTotal + Number(item.count);
  }

  const yearCounts = new Map<string, number>();
  for (const item of yearsAsked) {
    yearCounts.set(item.bucket, Number(item.count));
  }

  let unreadText = "";
  if (Number(unreadPostings) > 0) {
    unreadText = ` ${unreadPostings} older applications haven't been read yet`
  }

  // Nothing has been read yet, so there is nothing to show
  if (readTotal === 0) {
    return null;
  }

  return (
    <section style={{marginTop: 36}}>
      <p className="section-label">Requirements at a glance</p>
        <p className="insight-note">
          {readTotal} postings read by the AI. Check one against its posting before you trust it.{unreadText}
        </p>
    
        <div className="blank-form">
          {blankLines("Degree", DEGREE_LINES, degreeCounts)}
          {blankLines("Experience", YEAR_LINES, yearCounts)}
        </div>
    </section>
  )
}