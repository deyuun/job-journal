import { useEffect, useState } from "react"
import { type DashboardData, getDashboard, getResponses, getSummary, Period, ResponsesData, updateStage, WeekFacts, WeeklySummary, writeSummary } from "../api"
import StageStrip from "../components/insights/StageStrip";
import Funnel from "../components/insights/Funnel";
import TopSkills from "../components/insights/TopSkills";
import RequirementStamps from "../components/insights/RequirementStamps";
import QuietList from "../components/insights/QuietList";
import ResponseSquares from "../components/insights/ResponseSquares";
import ThisWeek from "../components/insights/ThisWeek";

export default function Dashboard(){
  const [data, setData] = useState<DashboardData | null>(null);

  async function load() {
    const result = await getDashboard();
    setData(result);
  }
  
  useEffect(() => {
    load();
  }, [])

  if (!data) {
    return <p style={{color: "var(--ink-soft)"}}>Loading...</p>;
  }

  return (
    <div>
      <ThisWeek />
      <StageStrip currentStanding={data.currentStanding} />
      <Funnel funnel={data.funnel} />
      <ResponseSquares />
      <RequirementStamps 
        degrees={data.degrees} 
        yearsAsked={data.yearsAsked} 
        unreadPostings={data.unreadPostings}
      />
      <TopSkills topSkills={data.topSkills} />
      <QuietList stalled={data.stalled} onChanged={load}/>
    </div>
  )
}