import type { Application } from "../../api"
import type { MonthGroupData } from "../../lib/month"
import { STAGES } from "../../lib/stages"
import ApplicationRow from "./ApplicationRow"

type Props = {
  group: MonthGroupData;
  isOpen: boolean;
  expandedId: number | null;
  onToggleMonth: () => void;
  onToggleApp: (id: number) => void;
  onStageChange: (id: number, stage: string) => void;
  onDateChange: (id: number, value: string) => void;
  onDelete: (id: number, company: string) => void;
  onChanged: () => void;
};

// "2 interview, 1 rejected", in the same order as the STAGES list
function stageSummary(apps: Application[]): string {
  const parts: string[] = [];

  for (const stage of STAGES) {
    const count = apps.filter((app) => app.currentStage === stage).length;

    if (count > 0) {
      parts.push(`${count} ${stage}`);
    }
  }

  return parts.join(", ");
}

function countLabel(count: number): string {
  if (count === 1) {
    return "1 application";
  }

  return `${count} applications`;
}

export default function MonthGroup({
  group,
  isOpen,
  expandedId,
  onToggleMonth,
  onToggleApp,
  onStageChange,
  onDateChange,
  onDelete,
  onChanged,
}: Props) {
  let monthSymbol = "+";
  if (isOpen) {
    monthSymbol = "−";
  }

  return (
    <div>
      <div className="month-row" onClick={onToggleMonth}>
        <span className="month-toggle" style={{ color: "var(--pine)" }}>{monthSymbol}</span>
        <span className="month-label">{group.label}</span>
        <span className="month-count">{countLabel(group.apps.length)}</span>
        <span className="month-meta">{stageSummary(group.apps)}</span>
      </div>

      {isOpen && (
        <div className="unfold">
          <div className="month-body">
            {group.apps.map((app) => (
              <ApplicationRow
                key={app.id}
                app={app}
                isExpanded={expandedId === app.id}
                onToggle={() => onToggleApp(app.id)}
                onStageChange={(stage) => onStageChange(app.id, stage)}
                onDateChange={(value) => onDateChange(app.id, value)}
                onDelete={() => onDelete(app.id, app.company)}
                onChanged={onChanged}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}