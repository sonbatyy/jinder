/**
 * Canonical skill vocabulary. Seeded into the Skill table and used by the CV
 * parser for keyword extraction, so parsed skills line up with role
 * requirements as exact ids rather than free text.
 */
export const SKILL_VOCABULARY = [
  // languages
  "TypeScript", "JavaScript", "Python", "Java", "Kotlin", "Go", "Rust", "C#", "C++",
  "Ruby", "PHP", "Swift", "Scala", "Elixir", "SQL", "Bash",
  // frontend
  "React", "Next.js", "Vue", "Angular", "Svelte", "Tailwind CSS", "HTML", "CSS",
  "Redux", "React Native", "Accessibility", "Figma",
  // backend & platform
  "Node.js", "Express", "NestJS", "Spring Boot", "Quarkus", "Django", "Flask",
  "FastAPI", "GraphQL", "REST APIs", "gRPC", "Microservices", "Kafka", "RabbitMQ",
  "Redis", "Elasticsearch",
  // data
  "PostgreSQL", "MySQL", "MongoDB", "Neo4j", "Cassandra", "DynamoDB", "Snowflake",
  "dbt", "Airflow", "Spark", "Pandas", "NumPy", "scikit-learn", "PyTorch",
  "TensorFlow", "Machine Learning", "Data Analysis", "Power BI", "Tableau",
  // infra
  "Docker", "Kubernetes", "Terraform", "AWS", "Azure", "GCP", "CI/CD", "Jenkins",
  "GitHub Actions", "Linux", "Observability", "Prometheus", "Grafana", "Nginx",
  // security
  "Security", "Penetration Testing", "IAM", "Cryptography", "GDPR",
  // enterprise
  "ServiceNow", "Salesforce", "SAP", "Workday", "Jira", "Confluence",
  // product & design
  "Product Management", "Roadmapping", "User Research", "A/B Testing",
  "Product Analytics", "UX Design", "UI Design", "Design Systems", "Prototyping",
  "Wireframing",
  // ways of working
  "Agile", "Scrum", "Kanban", "Stakeholder Management", "Technical Writing",
  "Mentoring", "Hiring", "Public Speaking", "Team Leadership",
  // business
  "Sales", "B2B Sales", "Marketing", "SEO", "Content Strategy", "Customer Success",
  "Finance", "Accounting", "Recruiting", "People Operations", "Negotiation",
] as const;

export function slugifySkill(name: string) {
  return name
    .toLowerCase()
    .replace(/\+/g, "plus")
    .replace(/#/g, "sharp")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Ranked skill suggestions. Prefix beats contains, and an empty box shows the
 * whole vocabulary, because the chevron is a request to see all of it.
 */
export function searchSkills(query: string, limit = 8): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return SKILL_VOCABULARY.slice(0, limit);

  const startsWith: string[] = [];
  const contains: string[] = [];
  for (const name of SKILL_VOCABULARY) {
    const lower = name.toLowerCase();
    if (lower.startsWith(q)) startsWith.push(name);
    else if (lower.includes(q)) contains.push(name);
  }
  return [...startsWith, ...contains].slice(0, limit);
}
