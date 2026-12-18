const DEGREE_ROWS = [
  {key: "required", label: "required"},
  {key: "preferred", label: "preferred"},
  {key: "none", label: "not mentioned"},
];


const YEAR_ROWS = ["0-1 years", "2 years", "3+ years", "not stated"];

type Props = {
  degrees: { degree: string; count: number }[];
  yearsAsked: { bucket: string; count: number }[];
  unreadPostings: number;
};

// A row of stamped boxes, each with a big number. A zero fades.
function stampRow(rows: { label: string; count: number }[]) {
  return (
    <div className="stamp-row">
      {rows.map((item) => {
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
  );
}

export default function RequirementStamps({degrees, yearsAsked, unreadPostings}: Props) {
    // Postings the AI has read, split by what they say about a degree
  let readTotal = 0;
  const degreeRows: {label: string; count: number}[] = [];
  for (const row of DEGREE_ROWS) {
    const found = degrees.find((item) => item.degree === row.key);
    let count = 0;
    if (found) {
      count = Number(found.count);
    }
    degreeRows.push({ label: row.label, count });
    readTotal = readTotal + count;
  }

  const yearRows: {label: string; count: number}[] = [];
  for (const label of YEAR_ROWS) {
    const found = yearsAsked.find((item) => item.bucket === label);
    let count = 0;
    if (found) {
      count = Number(found.count);
    }
    yearRows.push({ label, count });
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
    
        <p className="sub-label">Degree</p>
        {stampRow(degreeRows)}
    
        <p className="sub-label">Years of experience asked</p>
        {stampRow(yearRows)}
    </section>
  )
}