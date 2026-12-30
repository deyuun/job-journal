import { useState } from "react"
import MonthGroup from "../components/records/MonthGroup"
import { useApplications } from "../hooks/useApplications"
import { monthKey } from "../lib/dates"
import { groupByMonth } from "../lib/month"
import { EmptyRecords } from "../components/records/EmptyRecords"
import LoadingRecords from "../components/records/LoadingRecords"

type ApplicationsListProps = {
  visible: boolean;
  onAdd: () => void;
};

export default function ApplicationsList({ visible, onAdd }: ApplicationsListProps) {
  const { apps, loading, load, changeStage, changeDate, remove } = useApplications(visible);

  // Which row (by application id) is expanded. null means nothing is expanded.
  const [expandedId, setExpandedId] = useState<number | null>(null);

  // Which months are open. Starts with only the current month
  const [openMonths, setOpenMonths] = useState<string[]>([monthKey(new Date())]);

  async function handleDateChange(id: number, value: string) {
    const saved = await changeDate(id, value);

    if (saved) {
      // Open the month it moved into
      const newMonth = value.slice(0, 7);
      if (!openMonths.includes(newMonth)) {
        setOpenMonths([...openMonths, newMonth]);
      }
    }
  }

  async function handleDelete(id: number, company: string) {
    const confirmed = window.confirm(
      `Delete the ${company} application? This can't be undone.`,
    );
    if (!confirmed) {
      return;
    }
    await remove(id);
  }

  function toggleExpanded(id: number) {
    if (expandedId === id) {
      setExpandedId(null);
    } else {
      setExpandedId(id);
    }
  }

  function toggleMonth(key: string) {
    if (openMonths.includes(key)) {
      // Already open, so close it by leaving it out of the list
      setOpenMonths(openMonths.filter((openKey) => openKey !== key));
    } else {
      setOpenMonths([...openMonths, key]);
    }
  }

  if (loading) {
    return <LoadingRecords />;
  }
  if (apps.length === 0) {
    return <EmptyRecords onAdd={onAdd} />
  }

  const groups = groupByMonth(apps);

  return (
    <div>
      {groups.map((group) => (
        <MonthGroup
          key={group.key}
          group={group}
          isOpen={openMonths.includes(group.key)}
          expandedId={expandedId}
          onToggleMonth={() => toggleMonth(group.key)}
          onToggleApp={toggleExpanded}
          onStageChange={changeStage}
          onDateChange={handleDateChange}
          onDelete={handleDelete}
          onChanged={load}
        />
      ))}
    </div>
  )
}