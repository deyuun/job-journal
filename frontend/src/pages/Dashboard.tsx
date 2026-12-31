import Funnel from "../components/insights/Funnel"
import LoadingInsights from "../components/insights/LoadingInsights"
import QuietList from "../components/insights/QuietList"
import RequirementStamps from "../components/insights/RequirementStamps"
import ResponseSquares from "../components/insights/ResponseSquares"
import ResponseTime from "../components/insights/ResponseTime"
import StageStrip from "../components/insights/StageStrip"
import ThisWeek from "../components/insights/ThisWeek"
import TopSkills from "../components/insights/TopSkills"
import { useDashboard } from "../hooks/useDashboard"

export default function Dashboard() {
  const { data, reload } = useDashboard();

  if (!data) {
    return <LoadingInsights />;
  }

  return (
    <div>
      <ThisWeek />
      <StageStrip currentStanding={data.currentStanding} />
      <Funnel funnel={data.funnel} />
      <ResponseSquares />
      <ResponseTime responseTime={data.responseTime} />
      <RequirementStamps
        degrees={data.degrees}
        yearsAsked={data.yearsAsked}
        unreadPostings={data.unreadPostings}
      />
      <TopSkills topSkills={data.topSkills} />
      <QuietList stalled={data.stalled} onChanged={reload} />
    </div>
  )
}