type Props = {
  responseTime: { typicalDays: number; longestDays: number } | null;
};

function usualText(days: number): string {
  if (days === 0) {
    return "on the same day";
  }
  if (days === 1) {
    return "in about a day";
  }
  return `in about ${days} days`;
}

// How long companies take to respond, in one sentence. It covers all time,
// whichever period is picked above it
export default function ResponseTime({ responseTime }: Props) {
  if (responseTime === null) {
    return null;
  }

  const { typicalDays, longestDays } = responseTime;

  return (
    <p className="response-time">
      So far, companies usually respond <b>{usualText(typicalDays)}</b>.
      {longestDays > typicalDays && longestDays > 1 && ` The longest wait was ${longestDays} days.`}
    </p>
  );
}