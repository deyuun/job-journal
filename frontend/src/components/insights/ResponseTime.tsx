type Props = {
  responseTime: { typicalDays: number; longestDays: number } | null;
};

function daysText(days: number): string {
  if (days === 0) {
    return "less than a day";
  }
  if (days === 1) {
    return "1 day";
  }
  return `${days} days`;
}

// How long companies take to respond, in one sentence. It says "so far" because
// it covers all time, whichever period is picked above it
export default function ResponseTime({ responseTime }: Props) {
  if (responseTime === null) {
    return null;
  }

  return (
    <p className="response-time">
      So far, a response usually takes <b>{daysText(responseTime.typicalDays)}</b>.
      The longest took {daysText(responseTime.longestDays)}.
    </p>
  );
}