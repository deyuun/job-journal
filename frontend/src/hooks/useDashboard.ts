import { useEffect, useState } from "react"
import { type DashboardData, getDashboard } from "../api"

// Loads the insights numbers. reload fetches them again.
export function useDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);

  async function load() {
    const result = await getDashboard();
    setData(result);
  }

  useEffect(() => {
    load();
  }, []);

  return { 
    data, reload: load 
  };
}