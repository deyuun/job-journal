// The shape of the insights page, shown while the numbers are on their way
const STAGE_BOXES = [1, 2, 3, 4, 5, 6];
const BARS = [1, 2, 3, 4];

export default function LoadingInsights() {
  return (
    <div className="loading-insights" role="status">
      <p className="section-label">Counting your entries...</p>

      <div aria-hidden="true">
        <div className="summary-box loading-summary">
          <div className="ghost-blank" />
          <div className="ghost-blank" />
        </div>

        <div className="stage-strip">
          {STAGE_BOXES.map((box) => (
            <div className="stage-box loading-stage" key={box}>
              <div className="stage-bar" />
            </div>
          ))}
        </div>

        {BARS.map((bar) => (
          <div className="loading-bar" key={bar} />
        ))}
      </div>
    </div>
  );
}