// Empty ledger rows, shown while the real ones are on their way
const ROWS = [1, 2, 3, 4, 5];

export default function LoadingRecords() {
  return (
    <div className="loading-records" role="status">
      <p className="section-label">Finding your records...</p>
      {ROWS.map((row) => (
        <div className="ghost-row" key={row} aria-hidden="true">
          <span className="ghost-bar" />
          <span className="ghost-blank ghost-company" />
          <span className="ghost-blank ghost-role" />
          <span className="ghost-blank ghost-platform" />
          <span className="ghost-blank ghost-date" />
        </div>
      ))}
    </div>
  );
}