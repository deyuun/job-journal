type EmptyRecordsProps = {
  onAdd: () => void;
};

export function EmptyRecords({ onAdd }: EmptyRecordsProps) {
  // The month the first entry will land in
  const monthLabel = new Date().toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const rows = [];
  for (let i = 0; i < 3; i++) {
    rows.push(
      <div key={i} className="ghost-row">
        <span className="ghost-bar"></span>
        <span className="ghost-plus">+</span>
        <span className="ghost-blank ghost-company"></span>
        <span className="ghost-blank ghost-role"></span>
        <span className="ghost-blank ghost-platform"></span>
        <span className="ghost-blank ghost-date"></span>
      </div>
    );
  }

  return (
    <div className="empty-records">
      <div className="month-row">
        <span>-</span>
        <span className="month-label">{monthLabel}</span>
        <span className="month-meta">0 applications</span>
      </div>

      <div className="month-body">
        {rows}
        <p className="empty-text">
          No applications filed yet.{" "}
          <button type="button" className="guest-link" onClick={onAdd}>
            File the first one
          </button>
        </p>
      </div>
    </div>
  );
}