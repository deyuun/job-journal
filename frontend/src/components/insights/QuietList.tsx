import { useState } from "react";
import { updateStage } from "../../api";

type Props = {
  stalled: {id: number; company: string; role: string; current_stage: string; days_quiet: number}[];
  onChanged: () => void;
}

export default function QuietList({ stalled, onChanged}: Props) {
  const [quietOpen, setQuietOpen] = useState(false);
  const [quietError, setQuietError] = useState("");

  async function handleMarkGhosted(id: number) {
    try {
      await updateStage(id, "ghosted");
    } catch {
      setQuietError("Couldn't mark as ghosted.");
      return;
    }
  
    setQuietError("");
    // Tells the page to load its number again
    onChanged();
  }

  function toggleQuiet() {
    if (quietOpen) {
      setQuietOpen(false);
    } else {
      setQuietOpen(true);
    }
  }
  if (stalled.length === 0) {
    return null;
  }

  let quietSymbol = "+";
  if (quietOpen) {
    quietSymbol = "-";
  }

  let quietCount = `${stalled.length} applications`;
  if (stalled.length === 1) {
    quietCount = "1 application";
  }

  return (
    <section style={{marginTop: 36}}>
      <div className="quiet-head" onClick={toggleQuiet}>
          <span className="month-toggle" style={{color: 'var(--pine)'}}>{quietSymbol}</span>
          <span className="quiet-title">Gone quiet past 30 days</span>
          <span className="month-count">{quietCount}</span>
      </div>

      {quietOpen && (
        <div className="quiet-list">
          {stalled.map((item) => (
            <div className="ledger-row" key={item.id}>
              <div className="tab stalled" />
              <div className="ledger-company">{item.company}</div>
              <div className="ledger-role">{item.role}</div>

              <div className="quiet-days">
                {item.current_stage}, {Number(item.days_quiet)} days
              </div>

              <button className="quiet-action" onClick={() => handleMarkGhosted(item.id)}>
                ghost
              </button>
            </div>
          ))}      

          {quietError !== "" && (
            <p style={{ color: "var(--rust)", fontSize: 12, margin: "8px 0 0"}}>{quietError}</p>
          )}
        </div>
      )}      
    </section>
  )
}