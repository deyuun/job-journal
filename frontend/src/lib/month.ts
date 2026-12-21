import { Application } from "../api";
import { monthKey } from "./dates";

export type MonthGroupData = {
  key: string; // "2026-10", used to match and open/close groups
  label: string; // "October 2026", what shows on screen
  apps: Application[];
};

// The API sends applications request first, so the months are created
// newest first too and nothing needs sorting here
export function groupByMonth(apps: Application[]): MonthGroupData[] {
  const groups: MonthGroupData[] = [];

  for (const app of apps) {
    const date = new Date(app.dateApplied);
    const key = monthKey(date);

    const existing = groups.find((group) => group.key === key);
    if (existing) {
      existing.apps.push(app);
    } else {
      groups.push({
        key,
        label: date.toLocaleDateString('en-US', {
          month: 'long',
          year: 'numeric',
        }),
        apps: [app],
      });
    }
  }

  return groups;
}
