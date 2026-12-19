import { useEffect, useState } from "react"
import { getResponses, type Period, type ResponsesData } from "../api"

// The Employer responses numbers for a period. They load again when the period changes
export function useResponses() {
  const [period, setPeriod] = useState<Period>("all");
  const [responses, setResponses] = useState<ResponsesData | null>(null);

  // "cancelled" stops a slow answer for an old period from replacing a newer one
  useEffect(() => {
    let cancelled = false;

    async function loadResponses() {
      try {
        const result = await getResponses(period);
        if (!cancelled) {
          setResponses(result);
        }
      } catch {
        // The section stays as it was
      }
    }

    loadResponses();

    return () => {
      cancelled = true;
    };
  }, [period]);

  return { period, setPeriod, responses };
}