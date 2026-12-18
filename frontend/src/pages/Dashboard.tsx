import { useEffect, useState } from "react"
import { type DashboardData, getDashboard, getResponses, getSummary, Period, ResponsesData, updateStage, WeekFacts, WeeklySummary, writeSummary } from "../api"
import { stageClass, STAGES } from "../lib/stages";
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
      <RequirementStamps degrees={data.degrees} yearsAsked={data.yearsAsked} unreadPostings={data.unreadPostings}/>
      <TopSkills topSkills={data.topSkills} />
      <QuietList stalled={data.stalled} onChanged={load}/>
      
    </div>
  )
}
// feat(frontend): restyle standing page with strip, add stalled list count days
// - right now a strip of big numbers. Stages are shown in pipeline order, and counts are turned into numbers
// - the stalled list now says how many it has been since each application's last change, longest quiet first
// - put the page on a lightly veiled sheet