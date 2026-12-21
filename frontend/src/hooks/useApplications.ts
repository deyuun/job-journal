import { useEffect, useState } from "react"
import { type Application, deleteApplication, getApplications, updateDate, updateStage } from "../api"

// Loads the list of applications and holds the things you can do to one
export function useApplications() {
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    const data = await getApplications();
    setApps(data);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function changeStage(id: number, stage: string) {
    await updateStage(id, stage);
    load();
  }

  // Returns true when the date was saved, so the page can open the month
  // the application moved into
  async function changeDate(id: number, value: string): Promise<boolean> {
    if (value === "") {
      return false;
    }

    const year = Number(value.slice(0, 4));
    if (year < 2000) {
      return false;
    }

    await updateDate(id, value);
    load();
    return true;
  }

  async function remove(id: number) {
    await deleteApplication(id);
    load();
  }

  return { apps, loading, load, changeStage, changeDate, remove };
}