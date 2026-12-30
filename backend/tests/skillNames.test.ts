import { describe, expect, it } from "vitest";
import { cleanSkills, countSkills } from "../src/services/skillNames.js";

describe("cleanSkills", () => {
  it("gives different spellings one name", () => {
    expect(cleanSkills(["JS", "Javascript", "JavaScript"])).toEqual(["JavaScript"]);
    expect(cleanSkills(["node js", "NodeJS", "Node.js"])).toEqual(["Node.js"]);
  });

  it("keeps similar names apart", () => {
    const skills = ["Java", "JavaScript", "C#", "C++", "React", "React Native"];
    expect(cleanSkills(skills)).toEqual(skills);
  });

  it("keeps a skill that isn't in the list", () => {
    expect(cleanSkills(["Patient Care"])).toEqual(["Patient Care"]);
  });

  it("skips empty names", () => {
    expect(cleanSkills(["", "   ", "SQL"])).toEqual(["SQL"]);
  });
});

describe("countSkills", () => {
  it("counts an application once, even with two spellings", () => {
    const rows = [
      { application_id: 1, requirement: "JS" },
      { application_id: 1, requirement: "JavaScript" },
    ];
    expect(countSkills(rows)).toEqual([{ requirement: "JavaScript", count: "1" }]);
  });

  it("adds up applications and puts the most asked first", () => {
    const rows = [
      { application_id: 1, requirement: "SQL" },
      { application_id: 1, requirement: "ReactJS" },
      { application_id: 2, requirement: "React" },
    ];
    expect(countSkills(rows)).toEqual([
      { requirement: "React", count: "2" },
      { requirement: "SQL", count: "1" },
    ]);
  });

  it("returns nothing when there are no skills", () => {
    expect(countSkills([])).toEqual([]);
  });
});