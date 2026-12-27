import { useEffect, useState } from "react"
import { getSummary, type WeeklySummary, writeSummary } from "../api"

// The weekly summary: the saved one, and a way to write a new one
export function useSummary() {
  // null means it hasn't loaded yet
  const [summary, setSummary] = useState<WeeklySummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [unchanged, setUnchanged] = useState(false);

  // On load this only asks for the saved summary. It never calls the AI.
  useEffect(() => {
    async function loadSummary() {
      try {
        const saved = await getSummary();
        setSummary(saved);
      } catch {
        // Having no summary to show is fine
      }
    }
    loadSummary();
  }, []);

  async function write() {
    setBusy(true);
    setError("");
    setUnchanged(false);

    try {
      const result = await writeSummary();
      setSummary(result);
      setUnchanged(result.cached);
    } catch (problem) {
      let message = "Couldn't write the summary. Try again in a minute.";
      if (problem instanceof Error) {
        message = problem.message;
      }
      setError(message);
    }

    setBusy(false);
  }

  return { summary, busy, error, unchanged, write };
}