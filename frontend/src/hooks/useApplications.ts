import { useContext, useEffect, useState } from "react"
import { type Application, deleteApplication, getApplications, updateDate, updateStage } from "../api"
import { GuestContext } from "../lib/guestContext";
import { loadGuestEntries, setGuestStage, setGuestDate, deleteGuestEntry } from "../lib/guestStore";
import { toApplication } from "../lib/guestAdapter";

// Loads the list of applications and holds the things you can do to one.
// Guests read and write this browser's storage signed-in people use the API
export function useApplications(visible: boolean) {
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const isGuest = useContext(GuestContext);
  const [failed, setFailed] = useState(false);

  async function load() {
    if (isGuest) {
      setApps(loadGuestEntries().map(toApplication));
      setLoading(false);
      return;
    }

    try {
      const data = await getApplications();
      setApps(data);
      setFailed(false);
    } catch {
      setFailed(true);
    }
    setLoading(false);
  }

  useEffect(() => {
    if (visible) {
      load();
    }
  }, [visible]);

  async function changeStage(id: number, stage: string) {
    if (isGuest) {
      setGuestStage(id, stage);
    } else {
      await updateStage(id, stage);
    }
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

    if (isGuest) {
      setGuestDate(id, value);
    } else {
      await updateDate(id, value);
    }
    load();
    return true;
  }

  async function remove(id: number) {
    if (isGuest) {
      deleteGuestEntry(id);
    } else {
      await deleteApplication(id);
    }
    load();
  }

  return { 
    apps, 
    loading,
    failed, 
    load, 
    changeStage, 
    changeDate, 
    remove 
  };
}