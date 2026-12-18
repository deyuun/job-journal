import { STAGES } from "../../lib/stages";

type Props = {
  funnel: {
    stage: string; count: number
  }[];
}

export default function Funnel({ funnel }: Props){
  const everReached: { stage: string; count: number }[] = [];
  for (const stage of STAGES) {
    const found = funnel.find((item) => item.stage === stage);
    if (found) {
      everReached.push({
        stage, count: Number(found.count)
      })
    }
  }

  return (
    <section style={{marginTop: 36}}>
        <p className="section-label">Where applications have been</p>
        {everReached.map((item) => (
          <div className="tally-line" key={item.stage}>
            <span>{item.stage}</span>
            <span>{item.count}</span>
          </div>
        ))}
    </section>
  )
}