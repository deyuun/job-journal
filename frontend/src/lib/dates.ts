// "2026-10" for a date, using your local calendar (not UTC)
export function monthKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${date.getFullYear()}-${month}`;
}

// (e.g "Sep 14" for the row)
export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

// "Sep 14, 2026", for a logbook entry
export function timelineDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-Us', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}

// "2026-09-14", for a date input. It's built from local parts, because
// toISOString() would convert to UTC and can land on the wrong day.
export function toDateInputValue(iso: string): string {
  const date = new Date(iso);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}