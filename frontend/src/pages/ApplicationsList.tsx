import { useState } from "react"
import MonthGroup from "../components/records/MonthGroup"
import { useApplications } from "../hooks/useApplications"
import { monthKey } from "../lib/dates"
import { groupByMonth } from "../lib/month"
import { EmptyRecords } from "../components/records/EmptyRecords"
import LoadingRecords from "../components/records/LoadingRecords"
import ConfirmDelete from "../components/records/ConfirmDelete"

type ApplicationsListProps = {
  visible: boolean;
  onAdd: () => void;
};

export default function ApplicationsList({ visible, onAdd }: ApplicationsListProps) {
  const { apps, loading, failed, load, changeStage, changeDate, remove } = useApplications(visible);

  // Which row (by application id) is expanded. null means nothing is expanded.
  const [expandedId, setExpandedId] = useState<number | null>(null);

  // Which months are open. Starts with only the current month
  const [openMonths, setOpenMonths] = useState<string[]>([monthKey(new Date())]);

  // The entry someone is about to delete. null means no popup
  const [toDelete, setToDelete] = useState<{ id: number; company: string } | null>(null);

  // What's typed on the search line. Empty means show everything
  const [search, setSearch] = useState("");

  // The search line stays hidden until "find" is clicked
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const term = search.trim().toLowerCase();
  const isSearching = term !== "";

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

  function handleDelete(id: number, company: string) {
    setToDelete({ id, company });
  }

  function toggleExpanded(id: number) {
    if (expandedId === id) {
      setExpandedId(null);
    } else {
      setExpandedId(id);
    }
  }

  function closeSearch() {
    setSearch("");
    setIsSearchOpen(false);
  }

  function toggleMonth(key: string) {
    // Search results stay open, so there's nothing to toggle
    if (isSearching) {
      return;
    }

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
  if (failed && apps.length === 0) {
    return (
      <p className="empty-text">
        Couldn't reach your records.{" "}
        <button type="button" className="guest-link" onClick={load}>
          Try again
        </button>
      </p>
    );
  }
  if (apps.length === 0) {
    return <EmptyRecords onAdd={onAdd} />
  }

  // Every text includes "", so an empty search keeps all of them
  const matches = apps.filter((app) => {
    const company = app.company.toLowerCase();
    const role = app.role.toLowerCase();
    return company.includes(term) || role.includes(term);
  });

  const groups = groupByMonth(matches);

  let resultNote = "";
  if (isSearching) {
    if (matches.length === 0) {
      resultNote = `No company or role matches "${search.trim()}".`;
    } else {
      resultNote = `${matches.length} found`;
    }
  }

  let listClass = "";
  if (isSearching) {
    listClass = "searching";
  }

  return (
    <div className={listClass}>
      <div className="search-bar">
        <p className="search-note" aria-live="polite">{resultNote}</p>
        {!isSearchOpen && (
          <button type="button" className="link-button search-open" onClick={() => setIsSearchOpen(true)}>
            find
          </button>
        )}
        {isSearchOpen && (
          <div className="search-field">
            <input
              type="text"
              className="search-input"
              aria-label="Search by company or role"
              placeholder="  company or role…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
            />
            <button type="button" className="link-button" onClick={closeSearch}>
              close
            </button>
          </div>
        )}
      </div>

      {groups.map((group) => (
        <MonthGroup
          key={group.key}
          group={group}
          isOpen={isSearching || openMonths.includes(group.key)}
          expandedId={expandedId}
          onToggleMonth={() => toggleMonth(group.key)}
          onToggleApp={toggleExpanded}
          onStageChange={changeStage}
          onDateChange={handleDateChange}
          onDelete={handleDelete}
          onChanged={load}
        />
      ))}
      {toDelete !== null && (
        <ConfirmDelete
          company={toDelete.company}
          onDelete={() => remove(toDelete.id)}
          onClose={() => setToDelete(null)}
        />
      )}
    </div>
  )
}