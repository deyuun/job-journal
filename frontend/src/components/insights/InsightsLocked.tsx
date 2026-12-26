type InsightsLockedProps = {
  onSignIn: () => void;
};

export function InsightsLocked({ onSignIn }: InsightsLockedProps) {
  return (
    <div className="insights-locked">
      <h2>Insights unlock when you sign in</h2>
      <p>
        They read your applications to show who replied, what employers ask for,
        and a short weekly summary. Anything you log here comes with you.
      </p>
      <div className="locked-sample" aria-hidden="true">
        <span className="sample-square filled"></span>
        <span className="sample-square filled"></span>
        <span className="sample-square"></span>
        <span className="sample-square"></span>
        <span className="sample-square"></span>
      </div>
      <p className="locked-caption">Sample only</p>
      <button type="button" onClick={onSignIn}>Sign in</button>
    </div>
  );
}