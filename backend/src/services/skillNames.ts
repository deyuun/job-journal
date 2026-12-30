// Different ways people write the same skill. On the left is the name the app
// uses, and on the right are the other spellings. Capital letters, spaces, dots
// and dashes don't matter, so "node js" and "Node.JS" both match "nodejs"
const SPELLINGS: Record<string, string[]> = {
  "JavaScript": ["javascript", "js", "ecmascript", "es6", "vanilla js"],
  "TypeScript": ["typescript", "ts"],
  "Node.js": ["nodejs", "node"],
  "React": ["react", "reactjs"],
  "Next.js": ["nextjs"],
  "Vue.js": ["vuejs", "vue"],
  "Nuxt.js": ["nuxtjs", "nuxt"],
  "Angular": ["angular"],
  "AngularJS": ["angularjs"],
  "Express.js": ["expressjs", "express"],
  "NestJS": ["nestjs"],
  "HTML": ["html", "html5"],
  "CSS": ["css", "css3"],
  "Sass": ["sass", "scss"],
  "Tailwind CSS": ["tailwindcss", "tailwind"],
  "Bootstrap": ["bootstrap"],
  "jQuery": ["jquery"],
  "PHP": ["php"],
  "Python": ["python", "python3"],
  "Go": ["go", "golang"],
  "C#": ["c#", "csharp"],
  "C++": ["c++", "cpp"],
  ".NET": ["net", "dotnet", "net core", "dotnet core"],
  "ASP.NET": ["aspnet", "aspnet core"],
  "PostgreSQL": ["postgresql", "postgres"],
  "MySQL": ["mysql"],
  "SQL Server": ["sql server", "mssql", "microsoft sql server", "ms sql server", "ms sql"],
  "MongoDB": ["mongodb", "mongo"],
  "AWS": ["aws", "amazon web services"],
  "Google Cloud": ["google cloud", "gcp", "google cloud platform"],
  "Azure": ["azure", "microsoft azure"],
  "Kubernetes": ["kubernetes", "k8s"],
  "Docker": ["docker"],
  "GitHub": ["github"],
  "GitLab": ["gitlab"],
  "CI/CD": ["ci/cd", "cicd"],
  "REST APIs": ["rest api", "rest apis", "rest", "restful api", "restful apis", "restful"],
  "GraphQL": ["graphql"],
  "Java": [],
  "Ruby": [],
  "Kotlin": [],
  "Swift": [],
  "Dart": [],
  "Rust": [],
  "SQL": [],
  "Bash": ["bash scripting", "shell scripting", "shell"],
  "VB.NET": ["visual basic net"],
  "React Native": [],
  "Svelte": ["sveltejs"],
  "Material UI": ["mui"],
  "Redux": ["redux toolkit"],
  "Vite": ["vitejs"],
  "Webpack": [],
  "Laravel": [],
  "CodeIgniter": [],
  "Django": [],
  "Flask": [],
  "FastAPI": [],
  "Spring Boot": [],
  "Ruby on Rails": ["rails", "ror"],
  "MariaDB": [],
  "Oracle": ["oracle db", "oracle database"],
  "Redis": [],
  "SQLite": [],
  "Firebase": ["google firebase"],
  "Supabase": [],
  "Elasticsearch": ["elastic search"],
  "Terraform": [],
  "Jenkins": [],
  "GitHub Actions": [],
  "Git": [],
  "Bitbucket": [],
  "Linux": [],
  "Jira": [],
  "Figma": [],
  "Postman": [],
  "WordPress": [],
  "Shopify": [],
  "Salesforce": [],
  "Power BI": [],
  "Jest": [],
  "Vitest": [],
  "Cypress": [],
  "Playwright": [],
  "Selenium": [],
  "JUnit": [],
  "Excel": ["ms excel", "microsoft excel"],
  "Microsoft Office": ["ms office", "microsoft office suite", "office 365", "microsoft 365"],
  "Google Workspace": ["g suite", "google suite"],
  "QuickBooks": ["quickbooks online"],
  "PRC License": ["prc licensed", "prc id"],
  "Driver's License": ["drivers license", "driving license"],
};

// "Node.js", "node js" and "NODEJS" all become "nodejs"
function toKey(name: string): string {
  return name.toLowerCase().replace(/[\s._-]/g, "");
}

const nameByKey = new Map<string, string>();
for (const [name, spellings] of Object.entries(SPELLINGS)) {
  nameByKey.set(toKey(name), name);
  for (const spelling of spellings) {
    nameByKey.set(toKey(spelling), name);
  }
}

// Gives every skill its usual name and removes repeats. A skill that isn't in
// the list keeps the name it came with
export function cleanSkills(skills: string[]): string[] {
  const cleaned = new Map<string, string>();

  for (const skill of skills) {
    const trimmed = skill.trim();
    if (trimmed === "") {
      continue;
    }

    const name = nameByKey.get(toKey(trimmed)) ?? trimmed;
    const key = toKey(name);

    if (cleaned.has(key) === false) {
      cleaned.set(key, name);
    }
  }

  return [...cleaned.values()];
}

export type SkillCount = { requirement: string; count: string };

// Counts how many applications ask for each skill, most asked first. An
// application that says both "JS" and "JavaScript" counts once
export function countSkills(rows: Record<string, unknown>[]): SkillCount[] {
  const skillsByApplication = new Map<number, string[]>();
  for (const row of rows) {
    const id = Number(row.application_id);
    const skills = skillsByApplication.get(id) ?? [];
    skills.push(String(row.requirement));
    skillsByApplication.set(id, skills);
  }

  const totals = new Map<string, { name: string; count: number }>();
  for (const skills of skillsByApplication.values()) {
    for (const name of cleanSkills(skills)) {
      const key = toKey(name);
      const total = totals.get(key) ?? { name, count: 0 };
      total.count += 1;
      totals.set(key, total);
    }
  }

  return [...totals.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .map((total) => ({ requirement: total.name, count: String(total.count) }));
}