/**
 * A crowd to test against.
 *
 * The seed gives you eight candidates, which is enough to prove the matching
 * engine and not nearly enough to see what a queue looks like when it is
 * working. This generates as many as you ask for, spread across disciplines,
 * cities, seniorities and salary bands, so ranking, filtering, the two pane
 * list and the plan caps all have something real to chew on.
 *
 *   npm run db:fake          80 candidates
 *   npm run db:fake -- 250   as many as you like
 *
 * Deterministic and additive: the same run produces the same people, and
 * anybody already there is left alone.
 */
import { PrismaClient, type Availability, type RemotePref, type Seniority, type SkillLevel } from "@prisma/client";
import bcrypt from "bcryptjs";
import { computeStrength } from "../src/lib/profile-strength";
import { slugifySkill } from "../src/lib/cv/vocabulary";
import { CITIES } from "../src/lib/cities";
import { LANGUAGES } from "../src/lib/languages";

const db = new PrismaClient();
const PASSWORD = "password123";

/** One seeded generator, so a rerun makes the same crowd. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const DISCIPLINES = [
  {
    title: "Frontend Engineer",
    titles: ["Frontend Engineer", "Full Stack Engineer", "Mobile Engineer"],
    core: ["TypeScript", "React", "Next.js", "CSS", "HTML"],
    extra: ["Tailwind CSS", "Design Systems", "Accessibility", "Redux", "Vue", "Svelte", "React Native", "GraphQL"],
    headline: "Frontend engineer",
    focus: ["design systems", "accessibility", "performance", "component libraries", "mobile web"],
  },
  {
    title: "Backend Engineer",
    titles: ["Backend Engineer", "Full Stack Engineer", "Platform Engineer"],
    core: ["Java", "Spring Boot", "PostgreSQL", "REST APIs", "Docker"],
    extra: ["Kafka", "Microservices", "Redis", "Kubernetes", "gRPC", "Go", "Python", "Elasticsearch"],
    headline: "Backend engineer",
    focus: ["payments", "high throughput APIs", "event driven systems", "billing", "search"],
  },
  {
    title: "Data Engineer",
    titles: ["Data Engineer", "Analytics Engineer", "Data Scientist"],
    core: ["Python", "SQL", "Airflow", "dbt", "Snowflake"],
    extra: ["Spark", "Pandas", "Data Analysis", "Kafka", "AWS", "Tableau", "Power BI"],
    headline: "Data engineer",
    focus: ["warehouse modelling", "pipeline reliability", "analytics platforms", "streaming"],
  },
  {
    title: "Machine Learning Engineer",
    titles: ["Machine Learning Engineer", "Data Scientist", "Research Scientist"],
    core: ["Python", "PyTorch", "Machine Learning", "scikit-learn", "SQL"],
    extra: ["TensorFlow", "NumPy", "Spark", "AWS", "A/B Testing", "Data Analysis"],
    headline: "ML engineer",
    focus: ["recommendations", "ranking", "forecasting", "fraud detection", "computer vision"],
  },
  {
    title: "DevOps Engineer",
    titles: ["DevOps Engineer", "Site Reliability Engineer", "Platform Engineer"],
    core: ["Terraform", "Kubernetes", "AWS", "CI/CD", "Linux"],
    extra: ["Docker", "GitHub Actions", "Prometheus", "Grafana", "Observability", "Bash", "Azure", "GCP"],
    headline: "Platform engineer",
    focus: ["cost control", "developer experience", "zero downtime deploys", "multi region"],
  },
  {
    title: "Product Manager",
    titles: ["Product Manager", "Product Owner", "Group Product Manager"],
    core: ["Product Management", "Roadmapping", "User Research", "A/B Testing", "Stakeholder Management"],
    extra: ["Product Analytics", "SQL", "Agile", "Scrum", "Technical Writing"],
    headline: "Product manager",
    focus: ["marketplaces", "payments", "onboarding", "retention", "internal tools"],
  },
  {
    title: "Product Designer",
    titles: ["Product Designer", "UX Designer", "UI Designer"],
    core: ["UX Design", "UI Design", "Figma", "Prototyping", "User Research"],
    extra: ["Design Systems", "Wireframing", "Accessibility", "HTML", "CSS"],
    headline: "Product designer",
    focus: ["design systems", "end to end product work", "research led design", "complex forms"],
  },
  {
    title: "ServiceNow Developer",
    titles: ["ServiceNow Developer", "Salesforce Developer", "SAP Consultant"],
    core: ["ServiceNow", "JavaScript", "REST APIs", "Jira", "Agile"],
    extra: ["SQL", "Confluence", "Salesforce", "Workday", "Technical Writing"],
    headline: "ServiceNow developer",
    focus: ["ITSM", "platform integrations", "CMDB", "workflow automation"],
  },
  {
    title: "Security Engineer",
    titles: ["Security Engineer", "DevOps Engineer", "Backend Engineer"],
    core: ["Security", "IAM", "Penetration Testing", "Linux", "Cryptography"],
    extra: ["AWS", "Kubernetes", "GDPR", "Python", "Observability"],
    headline: "Security engineer",
    focus: ["application security", "cloud posture", "incident response", "compliance"],
  },
  {
    title: "Marketing Manager",
    titles: ["Marketing Manager", "Growth Marketer", "Content Strategist"],
    core: ["Marketing", "SEO", "Content Strategy", "Data Analysis", "A/B Testing"],
    extra: ["Product Analytics", "Stakeholder Management", "Public Speaking", "Negotiation"],
    headline: "Marketing manager",
    focus: ["demand generation", "lifecycle", "content", "brand", "product marketing"],
  },
  {
    title: "Account Executive",
    titles: ["Account Executive", "Sales Manager", "Customer Success Manager"],
    core: ["B2B Sales", "Sales", "Negotiation", "Stakeholder Management", "Customer Success"],
    extra: ["Salesforce", "Public Speaking", "Marketing", "Team Leadership"],
    headline: "Account executive",
    focus: ["mid market", "enterprise", "expansion", "new logos"],
  },
  {
    title: "Recruiter",
    titles: ["Recruiter", "Talent Partner", "People Operations Manager"],
    core: ["Recruiting", "Hiring", "People Operations", "Stakeholder Management", "Negotiation"],
    extra: ["Public Speaking", "Technical Writing", "Team Leadership", "Workday"],
    headline: "Talent partner",
    focus: ["engineering hiring", "scaling teams", "employer brand", "hiring process design"],
  },
];

const FIRST = [
  "Amara", "Luca", "Mei", "Ndidi", "Ivan", "Sofia", "Tariq", "Hana", "Diego", "Anouk",
  "Kwame", "Elif", "Mateo", "Yuki", "Omar", "Clara", "Rohan", "Ingrid", "Paulo", "Zara",
  "Nikolai", "Aisha", "Felix", "Priya", "Andrei", "Nour", "Jonas", "Lucia", "Kenji", "Fatima",
  "Emeka", "Alma", "Rafael", "Sunna", "Ali", "Marta", "Sebastien", "Ayanna", "Tomas", "Leila",
  "Bilal", "Greta", "Hugo", "Ines", "Karim", "Maja", "Noah", "Olga", "Pedro", "Rania",
];

const LAST = [
  "Okafor", "Rossi", "Chen", "Adeyemi", "Petrov", "Marques", "Haddad", "Kobayashi", "Alvarez", "De Vries",
  "Mensah", "Yilmaz", "Fernandez", "Tanaka", "Rahman", "Novak", "Sharma", "Larsen", "Costa", "Bennani",
  "Volkov", "Diallo", "Weber", "Iyer", "Popescu", "Khalil", "Berg", "Moreno", "Sato", "Zahra",
  "Nwosu", "Lindqvist", "Silva", "Jonsdottir", "Aziz", "Kowalska", "Dubois", "Baptiste", "Rivera", "Saad",
];

const SENIORITY: { value: Seniority; years: [number, number]; band: [number, number] }[] = [
  { value: "INTERN", years: [0, 1], band: [20000, 32000] },
  { value: "JUNIOR", years: [1, 3], band: [32000, 48000] },
  { value: "MID", years: [3, 6], band: [48000, 72000] },
  { value: "SENIOR", years: [6, 10], band: [70000, 100000] },
  { value: "LEAD", years: [9, 14], band: [90000, 125000] },
  { value: "PRINCIPAL", years: [12, 20], band: [110000, 160000] },
];

const REMOTE: RemotePref[] = ["REMOTE", "HYBRID", "ONSITE", "ANY"];
const AVAILABILITY: Availability[] = ["ACTIVELY_LOOKING", "ACTIVELY_LOOKING", "OPEN", "OPEN", "NOT_LOOKING"];
const LEVELS: SkillLevel[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT"];
const WORK: ("FULL_TIME" | "PART_TIME" | "CONTRACT" | "FREELANCE" | "INTERNSHIP")[] = [
  "FULL_TIME", "FULL_TIME", "FULL_TIME", "CONTRACT", "FREELANCE", "PART_TIME",
];

const COMPANIES = [
  "Vela", "Northbank", "Kestrel", "Lumen Labs", "Orbit", "Marca", "Foundry", "Bluecrest",
  "Halcyon", "Ridgeway", "Aster", "Tessera", "Wayfarer", "Meridian", "Cobalt", "Solstice",
];

const SCHOOLS = [
  "EPITA", "Universidade do Porto", "TU Delft", "KTH", "Politecnico di Milano", "UCL",
  "Trinity College Dublin", "Universidad Politécnica de Madrid", "Aalto University", "Cairo University",
  "University of Lagos", "IIT Bombay", "Nanyang Technological University", "McGill University",
];

const CURRENCIES = ["EUR", "EUR", "EUR", "GBP", "USD"];

const pick = <T,>(r: () => number, list: T[]): T => list[Math.floor(r() * list.length)];
const between = (r: () => number, lo: number, hi: number) => Math.floor(lo + r() * (hi - lo + 1));


/**
 * Create the profile, and clean up the account if it fails.
 *
 * The two are separate statements, so an error in the profile used to leave a
 * user row with nothing behind it, which breaks every page that assumes a
 * candidate has a profile.
 */
async function createProfileOrUndo(
  client: PrismaClient,
  userId: string,
  data: Omit<Parameters<PrismaClient["candidateProfile"]["create"]>[0]["data"], "userId" | "user">,
) {
  try {
    return await client.candidateProfile.create({ data: { ...data, userId } });
  } catch (err) {
    await client.user.delete({ where: { id: userId } }).catch(() => {});
    throw err;
  }
}

async function main() {
  const count = Number(process.argv[2] ?? 80);
  if (!Number.isFinite(count) || count < 1) {
    console.error("Give a number of candidates, for example: npm run db:fake -- 120");
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const skillCache = new Map<string, string>();

  const skillId = async (name: string) => {
    const cached = skillCache.get(name);
    if (cached) return cached;
    const slug = slugifySkill(name);
    const skill = await db.skill.upsert({ where: { slug }, create: { name, slug }, update: {} });
    skillCache.set(name, skill.id);
    return skill.id;
  };

  console.log(`Generating ${count} candidates…`);
  let made = 0;

  for (let i = 0; i < count; i += 1) {
    const r = rng(0xbeef + i * 7919);
    const handle = `tester${String(i + 1).padStart(3, "0")}`;
    const email = `${handle}@rcrut.test`;
    // The username is the identity here, not the address: the crowd generated
    // before the rename still carries the old domain and must not be doubled.
    if (
      await db.user.findFirst({
        where: { OR: [{ username: handle }, { email }, { email: `${handle}@jinder.test` }] },
        select: { id: true },
      })
    )
      continue;

    const discipline = pick(r, DISCIPLINES);
    const tier = SENIORITY[Math.min(SENIORITY.length - 1, Math.floor(r() * SENIORITY.length))];
    const first = pick(r, FIRST);
    const last = pick(r, LAST);
    const fullName = `${first} ${last}`;
    const city = pick(r, CITIES);
    const currency = pick(r, CURRENCIES);
    const years = between(r, tier.years[0], tier.years[1]);
    const low = Math.round(between(r, tier.band[0], tier.band[1]) / 1000) * 1000;
    const high = low + Math.round(between(r, 8, 25) / 1) * 1000;

    // Core skills plus a few from the discipline's neighbourhood, so queues
    // have both obvious fits and near misses to rank between.
    const skills = [...discipline.core];
    const extras = [...discipline.extra];
    for (let k = between(r, 1, 5); k > 0 && extras.length; k -= 1) {
      skills.push(extras.splice(Math.floor(r() * extras.length), 1)[0]);
    }

    const focus = pick(r, discipline.focus);
    // Some profiles are deliberately thin, so the strength meter, the
    // matchable threshold and the below the bar toggle all have something to
    // act on rather than a crowd where everybody is already at 90 percent.
    const sparse = r() < 0.22;
    const confidential = r() < 0.12;
    const boosted = r() < 0.15;
    const boostUntil = new Date();
    boostUntil.setDate(boostUntil.getDate() + between(r, 3, 28));

    // The account and the profile go in together. A half made candidate, a
    // user row with nothing behind it, breaks every page that assumes one.
    const user = await db.user.create({
      data: {
        email,
        username: handle,
        passwordHash,
        type: "CANDIDATE",
        emailVerified: true,
        consents: {
          create: [
            { kind: "TERMS", granted: true },
            { kind: "DATA_PROCESSING", granted: true },
            { kind: "AI_RANKING_DISCLOSURE", granted: true },
          ],
        },
      },
    });

    const startCurrent = new Date();
    startCurrent.setFullYear(startCurrent.getFullYear() - Math.max(1, Math.floor(years / 2)));
    const startFirst = new Date();
    startFirst.setFullYear(startFirst.getFullYear() - Math.max(2, years));
    const endFirst = new Date(startCurrent);

    const profile = await createProfileOrUndo(db, user.id, {
        fullName,
        headline: sparse ? "" : `${discipline.headline} · ${focus}`,
        bio: sparse
          ? ""
          : `${years} years of ${discipline.headline.toLowerCase()} work, most of it on ${focus}. I like problems where the constraints are real, and I would rather ship something small that holds than something large that does not.`,
        location: city,
        availability: pick(r, AVAILABILITY),
        remotePref: pick(r, REMOTE),
        salaryMin: sparse ? null : low,
        salaryMax: sparse ? null : high,
        salaryCurrency: currency,
        seniority: tier.value,
        desiredRoles: sparse ? [] : [pick(r, discipline.titles)],
        workTypes: [...new Set([pick(r, WORK), pick(r, WORK)])],
        confidential,
        boostActive: boosted,
        boostUntil: boosted ? boostUntil : null,
        linkedinUrl:
          r() < 0.6
            ? `https://www.linkedin.com/in/${first.toLowerCase()}-${last.toLowerCase().replace(/\s+/g, "")}-${between(r, 100, 999)}`
            : null,
        referralCode: `TEST${String(i + 1).padStart(4, "0")}`,
        experiences: {
          create: [
            {
              title: discipline.title,
              company: pick(r, COMPANIES),
              location: city,
              startDate: startCurrent,
              current: true,
              description: `Own ${focus} end to end, with two other engineers and a designer.`,
              sortIndex: 0,
            },
            ...(years > 3
              ? [
                  {
                    title: `Junior ${discipline.title}`,
                    company: pick(r, COMPANIES),
                    location: city,
                    startDate: startFirst,
                    endDate: endFirst,
                    current: false,
                    description: "First job out of university. Learned most of what I use daily here.",
                    sortIndex: 1,
                  },
                ]
              : []),
          ],
        },
        educations: sparse ? undefined : {
          create: [
            {
              school: pick(r, SCHOOLS),
              degree: r() < 0.35 ? "MSc Computer Science" : "BSc Computer Science",
              field: "",
              endYear: new Date().getFullYear() - years - between(r, 0, 2),
              sortIndex: 0,
            },
          ],
        },
        languages: {
          // A profile can only hold each language once, so the second pick
          // never comes from the same pool as the first.
          create: [
            { name: "English", level: r() < 0.4 ? "NATIVE" : "C1" },
            ...(r() < 0.7
              ? [{ name: pick(r, LANGUAGES.filter((l) => l !== "English").slice(0, 40)), level: "B2" }]
              : []),
          ],
        },
        links:
          r() < 0.5
            ? { create: [{ label: "GitHub", url: `https://github.com/${first.toLowerCase()}${between(r, 10, 99)}` }] }
            : undefined,
        certifications:
          r() < 0.3
            ? {
                create: [
                  {
                    name: pick(r, ["AWS Solutions Architect", "CKA", "Scrum Master", "Google Data Analytics"]),
                    issuer: pick(r, ["Amazon Web Services", "CNCF", "Scrum Alliance", "Google"]),
                    issuedAt: new Date(new Date().getFullYear() - between(r, 1, 4), 0, 1),
                  },
                ],
              }
            : undefined,
    });

    for (const [index, name] of (sparse ? skills.slice(0, 2) : skills).entries()) {
      await db.candidateSkill.create({
        data: {
          profileId: profile.id,
          skillId: await skillId(name),
          level: index < 3 ? LEVELS[between(r, 2, 3)] : LEVELS[between(r, 1, 2)],
          years: Math.max(1, years - index),
        },
      });
    }

    const counts = await db.candidateProfile.findUniqueOrThrow({
      where: { id: profile.id },
      include: {
        _count: {
          select: { skills: true, experiences: true, educations: true, certifications: true, languages: true, links: true },
        },
        documents: { where: { kind: "PHOTO" }, select: { id: true }, take: 1 },
      },
    });

    const { score } = computeStrength({
      headline: profile.headline,
      bio: profile.bio,
      hasPhoto: counts.documents.length > 0,
      location: profile.location,
      seniority: profile.seniority,
      salaryMin: profile.salaryMin,
      desiredRoles: profile.desiredRoles,
      skillCount: counts._count.skills,
      experienceCount: counts._count.experiences,
      educationCount: counts._count.educations,
      certificationCount: counts._count.certifications,
      languageCount: counts._count.languages,
      linkCount: counts._count.links,
    });
    await db.candidateProfile.update({ where: { id: profile.id }, data: { strengthScore: score } });
    made += 1;

    if (made % 20 === 0) console.log(`  ${made}…`);
  }

  const total = await db.candidateProfile.count();
  console.log(`
Done. ${made} new, ${total} candidates in total.

  Every generated account signs in with:
    tester001 … tester${String(count).padStart(3, "0")}   password "${PASSWORD}"

  They are spread across ${DISCIPLINES.length} disciplines, every seniority, and
  cities from the whole list, so queues actually have something to rank.
`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
