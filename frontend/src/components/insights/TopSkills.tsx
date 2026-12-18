type Props = {
  topSkills: {requirement: string; count: number}[];
}

export default function TopSkills({topSkills}: Props){
  let maxSkillCount = 1;
  for (const skill of topSkills) {
    if (Number(skill.count) > maxSkillCount) {
      maxSkillCount = Number(skill.count);
    }
  }

  return (
    <section style={{marginTop: 36}}>
      <p className="section-label">What keeps getting asked for</p>
        {topSkills.map((skill) => (
          <div className="skill-line" key={skill.requirement}>
            <div className="skill-head">
              <span>{skill.requirement}</span>
              <span className="count">{skill.count}</span>
            </div>

            <div className="skill-track">
              <div className="skill-fill" style={{ width: `${(Number(skill.count) / maxSkillCount) * 100}%` }} />
            </div>
          </div>
        ))}
    </section>
  )
}