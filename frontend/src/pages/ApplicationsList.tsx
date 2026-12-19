import { useEffect, useState } from "react"
import { type Application, deleteApplication, getApplications, updateDate, updateStage } from "../api"
import MonthGroup from "../components/records/MonthGroup"
import { monthKey } from "../lib/dates"
import { groupByMonth } from "../lib/month"

export default function ApplicationsList() {
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  // Which row (by application id) is expanded. null means nothing is expanded
  const [expandedId, setExpandedId] = useState<number | null>(null);

  // Which months are open. Starts with only the current month
  const [openMonths, setOpenMonths] = useState<string[]>([monthKey(new Date())]);

  async function load() {
    const data = await getApplications();
    setApps(data);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  // The logbook of an open row reloads itself when its stage changes
  async function handleStageChange(id: number, stage: string) {
    await updateStage(id, stage);
    load();
  }

  async function handleDateChange(id: number, value: string) {
    if (value === "") {
      return;
    }

    const year = Number(value.slice(0, 4));

    if (year < 2000) {
      return;
    }

    await updateDate(id, value);

    // Open the month it moved into
    const newMonth = value.slice(0, 7);
    if (!openMonths.includes(newMonth)) {
      setOpenMonths([...openMonths, newMonth]);
    }
    load();
  }

  async function handleDelete(id: number, company: string) {
    const confirmed = window.confirm(
      `Delete the ${company} application? This can't be undone.`,
    );
    if (!confirmed) {
      return;
    }
    await deleteApplication(id);
    load();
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
    return <p style={{ color: "var(--ink-soft)" }}>Retrieving records...</p>;
  }
  if (apps.length === 0) {
    return <p style={{ color: "var(--ink-soft)" }}>No applications filed yet.</p>;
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
          onStageChange={handleStageChange}
          onDateChange={handleDateChange}
          onDelete={handleDelete}
          onChanged={load}
        />
      ))}
    </div>
  )
}