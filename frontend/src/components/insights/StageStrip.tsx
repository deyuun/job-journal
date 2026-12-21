import { stageClass, STAGES } from "../../lib/stages";

type Props = {
  currentStanding: {current_stage: string; count: number}[];
}

export default function StageStrip({currentStanding}: Props){
  // The database sends the stages in any order (yours came back alphabetical),
  // so these loops put them in the same order as the pipeline.
  // The counts arrive as text from Postgres, so Number() turns them into numbers.
  const rightNow: { stage: string; count: number }[] = [];
  for (const stage of STAGES) {
    const found = currentStanding.find((item) => item.current_stage === stage);
    if (found) {
      rightNow.push({ stage, count: Number(found.count) });
    }
  }

  return (
      <section>
        <p className="section-label">Right now</p>
        <div className="stage-strip">
          {rightNow.map((item) => (
            <div className="stage-box" key={item.stage}>
              <div className={`stage-bar ${stageClass(item.stage)}`}/>
              <div className="stage-number">{item.count}</div>
              <div className="stage-name">{item.stage}</div>
            </div>
          ))}
        </div>
      </section>
  )
}