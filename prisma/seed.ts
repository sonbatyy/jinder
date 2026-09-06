/**
 * Demo data. Enough candidates and roles that the queues, scores and the
 * match → chat loop are all exercisable straight after `npm run db:seed`.
 *
 * Every account uses the password below.
 */
import { PrismaClient, type SkillLevel } from "@prisma/client";
import bcrypt from "bcryptjs";
import { SKILL_VOCABULARY, slugifySkill } from "../src/lib/cv/vocabulary";
import { computeStrength } from "../src/lib/profile-strength";

const db = new PrismaClient();
const PASSWORD = "password123";
/**
 * The two accounts you actually log in with. Everything else in this file is
 * the supporting cast: the pool a recruiter browses and the roles a candidate
 * swipes on. Those still exist, they are just not the ones you sign in as.
 */
const DEMO_PASSWORD = "admin";

function yearsAgo(years: number) {
  const d = new Date();
  d.setFullYear(d.getFullYear() - years);
  return d;
}

async function main() {
  console.log("Resetting…");
  // Order matters: children before parents.
  await db.$transaction([
    db.candidateNote.deleteMany(),
    db.pipelineCard.deleteMany(),
    db.message.deleteMany(),
    db.conversation.deleteMany(),
    db.meeting.deleteMany(),
    db.match.deleteMany(),
    db.swipe.deleteMany(),
    db.profileView.deleteMany(),
    db.savedSearch.deleteMany(),
    db.roleRequirement.deleteMany(),
    db.role.deleteMany(),
    db.vertical.deleteMany(),
    db.candidateSkill.deleteMany(),
    db.experience.deleteMany(),
    db.education.deleteMany(),
    db.certification.deleteMany(),
    db.candidateLanguage.deleteMany(),
    db.profileLink.deleteMany(),
    db.candidateProfile.deleteMany(),
    db.invoice.deleteMany(),
    db.subscription.deleteMany(),
    db.companyMember.deleteMany(),
    db.company.deleteMany(),
    db.referral.deleteMany(),
    db.notification.deleteMany(),
    db.consentRecord.deleteMany(),
    db.auditLog.deleteMany(),
    db.report.deleteMany(),
    db.skill.deleteMany(),
    db.user.deleteMany(),
  ]);

  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const demoHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  console.log("Skills…");
  await db.skill.createMany({
    data: SKILL_VOCABULARY.map((name) => ({ name, slug: slugifySkill(name) })),
  });
  const skills = await db.skill.findMany();
  const skillId = (name: string) => {
    const found = skills.find((s) => s.name === name);
    if (!found) throw new Error(`Unknown skill in seed: ${name}`);
    return found.id;
  };

  console.log("Verticals…");
  const verticals = await Promise.all(
    [
      { name: "Interns & early career", slug: "interns" },
      { name: "Full time", slug: "full-time" },
      { name: "Contract", slug: "contract" },
    ].map((v) => db.vertical.create({ data: v })),
  );
  const fullTime = verticals[1];
  const interns = verticals[0];

  console.log("Admin…");
  await db.user.create({
    data: { email: "admin@jinder.app", passwordHash, type: "ADMIN", emailVerified: true },
  });

  // ---------------------------------------------------------------- candidates

  type SeedCandidate = {
    email: string;
    fullName: string;
    headline: string;
    bio: string;
    location: string;
    seniority: "INTERN" | "JUNIOR" | "MID" | "SENIOR" | "LEAD" | "PRINCIPAL";
    remotePref: "ONSITE" | "HYBRID" | "REMOTE" | "ANY";
    availability: "ACTIVELY_LOOKING" | "OPEN" | "NOT_LOOKING";
    salaryMin: number;
    salaryMax: number;
    desiredRoles: string[];
    confidential?: boolean;
    boost?: boolean;
    skills: [string, SkillLevel, number][];
    experiences: { title: string; company: string; startYears: number; endYears: number | null; description: string }[];
    educations: { school: string; degree: string; field: string; endYear: number }[];
    languages: [string, string][];
    certifications?: string[];
    links?: [string, string][];
  };

  const candidates: SeedCandidate[] = [
    {
      email: "amina@example.com",
      fullName: "Amina Haddad",
      headline: "Senior Product Manager · payments & marketplaces",
      bio: "Nine years shipping payment products in Europe. I like problems where the regulation is as hard as the engineering, and I write my own SQL rather than waiting on a dashboard.",
      location: "Paris, France",
      seniority: "SENIOR",
      remotePref: "HYBRID",
      availability: "ACTIVELY_LOOKING",
      salaryMin: 80000,
      salaryMax: 100000,
      desiredRoles: ["Product Manager", "Group Product Manager"],
      boost: true,
      skills: [
        ["Product Management", "EXPERT", 9],
        ["Roadmapping", "EXPERT", 8],
        ["A/B Testing", "ADVANCED", 6],
        ["SQL", "ADVANCED", 7],
        ["Product Analytics", "ADVANCED", 6],
        ["Stakeholder Management", "EXPERT", 9],
        ["User Research", "INTERMEDIATE", 4],
        ["Agile", "ADVANCED", 8],
      ],
      experiences: [
        {
          title: "Senior Product Manager",
          company: "Northwind Payments",
          startYears: 4,
          endYears: null,
          description: "Own the merchant payouts roadmap. Took settlement latency from three days to same day for 40% of volume.",
        },
        {
          title: "Product Manager",
          company: "Cassini",
          startYears: 9,
          endYears: 4,
          description: "Launched the SEPA direct debit product from zero to €200M annual volume.",
        },
      ],
      educations: [{ school: "EPITA", degree: "MSc Computer Science", field: "Distributed systems", endYear: 2016 }],
      languages: [["French", "NATIVE"], ["English", "C1"], ["Arabic", "C2"]],
      certifications: ["Certified Scrum Product Owner"],
      links: [["LinkedIn", "https://linkedin.com/in/example"]],
    },
    {
      email: "tomas@example.com",
      fullName: "Tomás Rivera",
      headline: "ServiceNow developer · ITSM and platform integrations",
      bio: "I build on ServiceNow full-time and have done since 2018. Comfortable owning an instance end to end: scoped apps, integrations, upgrades that don't break on Friday.",
      location: "Madrid, Spain",
      seniority: "MID",
      remotePref: "REMOTE",
      availability: "ACTIVELY_LOOKING",
      salaryMin: 55000,
      salaryMax: 70000,
      desiredRoles: ["ServiceNow Developer", "Platform Engineer"],
      skills: [
        ["ServiceNow", "EXPERT", 7],
        ["JavaScript", "ADVANCED", 8],
        ["REST APIs", "ADVANCED", 6],
        ["SQL", "INTERMEDIATE", 5],
        ["Agile", "INTERMEDIATE", 5],
        ["Jira", "ADVANCED", 6],
      ],
      experiences: [
        {
          title: "ServiceNow Developer",
          company: "Iberia Systems",
          startYears: 4,
          endYears: null,
          description: "Own two production instances. Built the CMDB integration layer feeding 12 downstream systems.",
        },
        {
          title: "Junior Developer",
          company: "Grupo Delta",
          startYears: 7,
          endYears: 4,
          description: "ITSM workflows, incident automation, front line tooling.",
        },
      ],
      educations: [{ school: "Universidad Politécnica de Madrid", degree: "BSc Software Engineering", field: "", endYear: 2018 }],
      languages: [["Spanish", "NATIVE"], ["English", "B2"]],
    },
    {
      email: "wei@example.com",
      fullName: "Wei Chen",
      headline: "Staff frontend engineer · design systems",
      bio: "I care about the boring parts of frontend: bundle size, accessibility, and components other teams actually want to use. Currently employed, looking quietly.",
      location: "Berlin, Germany",
      seniority: "LEAD",
      remotePref: "REMOTE",
      availability: "OPEN",
      salaryMin: 95000,
      salaryMax: 120000,
      desiredRoles: ["Staff Engineer", "Frontend Lead"],
      confidential: true,
      skills: [
        ["TypeScript", "EXPERT", 9],
        ["React", "EXPERT", 9],
        ["Next.js", "ADVANCED", 5],
        ["Design Systems", "EXPERT", 6],
        ["Accessibility", "ADVANCED", 6],
        ["Tailwind CSS", "ADVANCED", 4],
        ["Team Leadership", "ADVANCED", 4],
        ["Mentoring", "ADVANCED", 5],
        ["GraphQL", "INTERMEDIATE", 3],
      ],
      experiences: [
        {
          title: "Staff Frontend Engineer",
          company: "Hafen GmbH",
          startYears: 3,
          endYears: null,
          description: "Design system used by 9 product teams. Cut median page weight by 38%.",
        },
        {
          title: "Senior Frontend Engineer",
          company: "Kobalt",
          startYears: 7,
          endYears: 3,
          description: "Rebuilt the checkout flow; led the TypeScript migration.",
        },
      ],
      educations: [{ school: "TU Berlin", degree: "BSc Informatik", field: "", endYear: 2015 }],
      languages: [["English", "C2"], ["German", "B2"], ["Mandarin", "NATIVE"]],
      links: [["GitHub", "https://github.com/example"]],
    },
    {
      email: "sofia@example.com",
      fullName: "Sofia Lindqvist",
      headline: "Data engineer · streaming pipelines",
      bio: "Kafka, Spark, and a strong preference for pipelines that page nobody at 3am.",
      location: "Amsterdam, Netherlands",
      seniority: "MID",
      remotePref: "HYBRID",
      availability: "ACTIVELY_LOOKING",
      salaryMin: 65000,
      salaryMax: 85000,
      desiredRoles: ["Data Engineer", "Platform Engineer"],
      skills: [
        ["Python", "EXPERT", 6],
        ["Kafka", "ADVANCED", 4],
        ["Spark", "ADVANCED", 4],
        ["Airflow", "ADVANCED", 5],
        ["SQL", "EXPERT", 6],
        ["PostgreSQL", "ADVANCED", 5],
        ["dbt", "INTERMEDIATE", 2],
        ["AWS", "ADVANCED", 4],
        ["Docker", "ADVANCED", 5],
      ],
      experiences: [
        {
          title: "Data Engineer",
          company: "Tulip Analytics",
          startYears: 3,
          endYears: null,
          description: "Own the event pipeline: 2B events/day through Kafka into the warehouse.",
        },
        {
          title: "Analytics Engineer",
          company: "Fjord",
          startYears: 6,
          endYears: 3,
          description: "Built the dbt layer and the first real data tests the company had.",
        },
      ],
      educations: [{ school: "KTH", degree: "MSc Data Science", field: "", endYear: 2019 }],
      languages: [["Swedish", "NATIVE"], ["English", "C1"], ["Dutch", "A2"]],
    },
    {
      email: "kofi@example.com",
      fullName: "Kofi Mensah",
      headline: "Backend engineer · Java, Quarkus, Kubernetes",
      bio: "JVM services in containers. I have run the on call rota, which changed how I write code.",
      location: "Paris, France",
      seniority: "SENIOR",
      remotePref: "ONSITE",
      availability: "OPEN",
      salaryMin: 70000,
      salaryMax: 90000,
      desiredRoles: ["Backend Engineer", "Platform Engineer"],
      skills: [
        ["Java", "EXPERT", 8],
        ["Quarkus", "ADVANCED", 4],
        ["Spring Boot", "ADVANCED", 7],
        ["Kubernetes", "ADVANCED", 5],
        ["Docker", "EXPERT", 6],
        ["PostgreSQL", "ADVANCED", 7],
        ["Kafka", "INTERMEDIATE", 3],
        ["Microservices", "ADVANCED", 6],
        ["Observability", "INTERMEDIATE", 3],
      ],
      experiences: [
        {
          title: "Senior Backend Engineer",
          company: "Rive Systems",
          startYears: 3,
          endYears: null,
          description: "Broke a Java monolith into eight services without one risky cutover.",
        },
        {
          title: "Backend Engineer",
          company: "Atelier Cloud",
          startYears: 8,
          endYears: 3,
          description: "Spring Boot APIs, Postgres, the usual, plus the migration to Kubernetes.",
        },
      ],
      educations: [{ school: "EPITA", degree: "MSc Software Engineering", field: "", endYear: 2016 }],
      languages: [["English", "C1"], ["French", "C1"]],
    },
    {
      email: "lea@example.com",
      fullName: "Léa Fontaine",
      headline: "Product design intern · looking for a first full-time role",
      bio: "Just finished my Master's. Two internships, a portfolio I'm proud of, and no bad habits yet.",
      location: "Lyon, France",
      seniority: "INTERN",
      remotePref: "HYBRID",
      availability: "ACTIVELY_LOOKING",
      salaryMin: 32000,
      salaryMax: 40000,
      desiredRoles: ["Product Designer", "UX Designer"],
      skills: [
        ["UX Design", "INTERMEDIATE", 2],
        ["UI Design", "INTERMEDIATE", 2],
        ["Figma", "ADVANCED", 3],
        ["Prototyping", "INTERMEDIATE", 2],
        ["User Research", "BEGINNER", 1],
        ["Wireframing", "INTERMEDIATE", 2],
      ],
      experiences: [
        {
          title: "Product Design Intern",
          company: "Studio Verre",
          startYears: 1,
          endYears: null,
          description: "Redesigned the onboarding flow; conversion up 12% in the A/B test.",
        },
      ],
      educations: [{ school: "Strate École de Design", degree: "MSc Interaction Design", field: "", endYear: 2025 }],
      languages: [["French", "NATIVE"], ["English", "B2"]],
      links: [["Portfolio", "https://example.com/portfolio"]],
    },
    {
      email: "marcus@example.com",
      fullName: "Marcus Oyelaran",
      headline: "DevOps engineer · Terraform, AWS, CI/CD",
      bio: "I automate the things people do twice. Terraform everything, then delete the runbook.",
      location: "Remote",
      seniority: "MID",
      remotePref: "REMOTE",
      availability: "ACTIVELY_LOOKING",
      salaryMin: 60000,
      salaryMax: 80000,
      desiredRoles: ["DevOps Engineer", "SRE"],
      skills: [
        ["Terraform", "EXPERT", 5],
        ["AWS", "EXPERT", 6],
        ["Kubernetes", "ADVANCED", 4],
        ["CI/CD", "EXPERT", 6],
        ["GitHub Actions", "ADVANCED", 4],
        ["Docker", "EXPERT", 6],
        ["Linux", "ADVANCED", 8],
        ["Prometheus", "INTERMEDIATE", 3],
        ["Python", "INTERMEDIATE", 4],
      ],
      experiences: [
        {
          title: "DevOps Engineer",
          company: "Meridian",
          startYears: 3,
          endYears: null,
          description: "Cut deploy time from 40 minutes to 6. Moved 30 repos onto one reusable pipeline.",
        },
        {
          title: "Systems Engineer",
          company: "Halcyon",
          startYears: 6,
          endYears: 3,
          description: "Ran the Linux fleet and the first Terraform modules.",
        },
      ],
      educations: [{ school: "University of Lagos", degree: "BSc Computer Science", field: "", endYear: 2019 }],
      languages: [["English", "NATIVE"]],
    },
    {
      email: "priya@example.com",
      fullName: "Priya Raman",
      headline: "ML engineer · recommendations and ranking",
      bio: "Ranking systems in production, not notebooks. I care about the offline/online gap more than the leaderboard.",
      location: "London, United Kingdom",
      seniority: "SENIOR",
      remotePref: "ANY",
      availability: "OPEN",
      salaryMin: 90000,
      salaryMax: 115000,
      desiredRoles: ["ML Engineer", "Applied Scientist"],
      skills: [
        ["Python", "EXPERT", 8],
        ["PyTorch", "ADVANCED", 5],
        ["Machine Learning", "EXPERT", 8],
        ["scikit-learn", "ADVANCED", 7],
        ["SQL", "ADVANCED", 7],
        ["Spark", "INTERMEDIATE", 4],
        ["AWS", "INTERMEDIATE", 4],
        ["A/B Testing", "ADVANCED", 5],
      ],
      experiences: [
        {
          title: "Senior ML Engineer",
          company: "Beacon Retail",
          startYears: 4,
          endYears: null,
          description: "Own the recommendations ranker. +7% added to cart, held for three quarters.",
        },
        {
          title: "Data Scientist",
          company: "Orchard",
          startYears: 8,
          endYears: 4,
          description: "Churn models, pricing experiments, and the experimentation platform.",
        },
      ],
      educations: [{ school: "Imperial College London", degree: "MSc Machine Learning", field: "", endYear: 2016 }],
      languages: [["English", "NATIVE"], ["Hindi", "C1"]],
    },
  ];

  console.log("Candidates…");
  const created: { id: string; userId: string; email: string }[] = [];

  for (const [i, c] of candidates.entries()) {
    const isDemoCandidate = c.email === "amina@example.com";
    const user = await db.user.create({
      data: {
        email: isDemoCandidate ? "admin2" : c.email,
        passwordHash: isDemoCandidate ? demoHash : passwordHash,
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

    const boostUntil = new Date();
    boostUntil.setMonth(boostUntil.getMonth() + 1);

    const profile = await db.candidateProfile.create({
      data: {
        userId: user.id,
        fullName: c.fullName,
        headline: c.headline,
        bio: c.bio,
        location: c.location,
        availability: c.availability,
        seniority: c.seniority,
        remotePref: c.remotePref,
        salaryMin: c.salaryMin,
        salaryMax: c.salaryMax,
        salaryCurrency: c.email === "amina@example.com" ? "EUR" : c.email === "priya@example.com" ? "GBP" : "EUR",
        desiredRoles: c.desiredRoles,
        confidential: c.confidential ?? false,
        boostActive: c.boost ?? false,
        boostUntil: c.boost ? boostUntil : null,
        referralCode: `JIND${String(i + 1).padStart(4, "0")}`,
        skills: {
          create: c.skills.map(([name, level, years]) => ({
            skillId: skillId(name),
            level,
            years,
          })),
        },
        experiences: {
          create: c.experiences.map((e, idx) => ({
            title: e.title,
            company: e.company,
            location: c.location,
            description: e.description,
            startDate: yearsAgo(e.startYears),
            endDate: e.endYears === null ? null : yearsAgo(e.endYears),
            current: e.endYears === null,
            sortIndex: idx,
          })),
        },
        educations: {
          create: c.educations.map((e, idx) => ({
            school: e.school,
            degree: e.degree,
            field: e.field,
            endYear: e.endYear,
            sortIndex: idx,
          })),
        },
        languages: { create: c.languages.map(([name, level]) => ({ name, level })) },
        certifications: { create: (c.certifications ?? []).map((name) => ({ name, verified: true })) },
        links: { create: (c.links ?? []).map(([label, url]) => ({ label, url })) },
      },
      include: {
        _count: {
          select: {
            skills: true,
            experiences: true,
            educations: true,
            certifications: true,
            languages: true,
            links: true,
          },
        },
      },
    });

    const { score } = computeStrength({
      headline: profile.headline,
      bio: profile.bio,
      hasPhoto: !!profile.photoUrl,
      location: profile.location,
      seniority: profile.seniority,
      salaryMin: profile.salaryMin,
      desiredRoles: profile.desiredRoles,
      skillCount: profile._count.skills,
      experienceCount: profile._count.experiences,
      educationCount: profile._count.educations,
      certificationCount: profile._count.certifications,
      languageCount: profile._count.languages,
      linkCount: profile._count.links,
    });
    await db.candidateProfile.update({ where: { id: profile.id }, data: { strengthScore: score } });
    created.push({ id: profile.id, userId: user.id, email: c.email });
  }

  // ---------------------------------------------------------------- company

  console.log("Company & team…");
  const owner = await db.user.create({
    data: { email: "admin1", passwordHash: demoHash, type: "COMPANY", emailVerified: true },
  });
  const recruiter = await db.user.create({
    data: { email: "recruiter@northwind.com", passwordHash, type: "COMPANY", emailVerified: true },
  });
  const viewer = await db.user.create({
    data: { email: "viewer@northwind.com", passwordHash, type: "COMPANY", emailVerified: true },
  });

  const company = await db.company.create({
    data: {
      name: "Northwind",
      slug: "northwind",
      website: "https://northwind.example",
      industry: "Fintech",
      sizeLabel: "120 people",
      description:
        "We build payment infrastructure for European marketplaces. Small teams, long horizons, and a real aversion to process for its own sake.",
      culture:
        "Five days in the office is not our thing. Most teams meet twice a week and write the rest down, and every engineer does a week of support per quarter, including the principals.",
      benefits: ["Hybrid, two days in", "2k learning budget", "Real parental leave", "Support week rotation"],
      verified: true,
      verifiedDomain: "northwind.com",
      plan: "GROWTH",
      seatsPurchased: 8,
      credits: 40,
      subscription: { create: { plan: "GROWTH", seats: 8, providerRef: "stub_sub_demo" } },
      invoices: {
        create: [
          { amountCents: 39900, description: "Growth plan, monthly", paidAt: yearsAgo(0) },
          { amountCents: 39900, description: "Growth plan, monthly", paidAt: new Date(Date.now() - 30 * 864e5) },
        ],
      },
      members: {
        create: [
          { userId: owner.id, role: "OWNER", title: "Jordan Reyes", joinedAt: new Date() },
          { userId: recruiter.id, role: "HIRING_MANAGER", title: "Sam Okafor", joinedAt: new Date() },
          { userId: viewer.id, role: "OBSERVER", title: "Robin Vance", joinedAt: new Date() },
        ],
      },
    },
  });

  console.log("Roles…");
  await db.role.create({
    data: {
      companyId: company.id,
      kind: "BROWSE",
      title: "Open browse",
      status: "OPEN",
      description: "No requirements set, so it sees every eligible candidate.",
    },
  });

  const roleSpecs = [
    {
      title: "Senior Product Manager",
      description:
        "Own the merchant payouts area end to end: discovery, the roadmap, and the trade offs with compliance. You'll work with three engineering teams and talk to merchants weekly.",
      seniority: "SENIOR" as const,
      remotePref: "HYBRID" as const,
      location: "Paris, France",
      minYears: 5,
      salaryMin: 75000,
      salaryMax: 95000,
      languages: ["English"],
      verticalId: fullTime.id,
      mustHaves: ["Product Management", "Roadmapping"],
      niceToHaves: ["A/B Testing", "SQL", "Product Analytics", "Stakeholder Management"],
    },
    {
      title: "ServiceNow Developer",
      description:
        "Own our ServiceNow instance: scoped apps, integrations with the payment stack, and upgrades that don't ruin anyone's weekend.",
      seniority: "MID" as const,
      remotePref: "REMOTE" as const,
      location: "Remote (EU)",
      minYears: 3,
      salaryMin: 55000,
      salaryMax: 72000,
      languages: ["English"],
      verticalId: fullTime.id,
      mustHaves: ["ServiceNow"],
      niceToHaves: ["JavaScript", "REST APIs", "Jira", "Agile"],
    },
    {
      title: "Staff Frontend Engineer",
      description:
        "Lead the design system and the frontend platform. This is a staff role with your hands on the code: you'll still write the hard components yourself.",
      seniority: "LEAD" as const,
      remotePref: "REMOTE" as const,
      location: "Remote (EU)",
      minYears: 7,
      salaryMin: 95000,
      salaryMax: 125000,
      languages: ["English"],
      verticalId: fullTime.id,
      mustHaves: ["TypeScript", "React"],
      niceToHaves: ["Design Systems", "Accessibility", "Next.js", "Mentoring", "Team Leadership"],
    },
    {
      title: "Backend Engineer (JVM)",
      description:
        "Java and Quarkus services on Kubernetes. We are part way through decomposing a monolith and want someone who has done it before without one risky cutover.",
      seniority: "SENIOR" as const,
      remotePref: "HYBRID" as const,
      location: "Paris, France",
      minYears: 5,
      salaryMin: 70000,
      salaryMax: 90000,
      languages: ["English", "French"],
      verticalId: fullTime.id,
      mustHaves: ["Java", "Kubernetes"],
      niceToHaves: ["Quarkus", "PostgreSQL", "Docker", "Microservices", "Kafka"],
    },
    {
      title: "Product Design Intern",
      description:
        "Six months, paid, with a real product surface of your own. We hire most of our interns, but there's no pressure to stay.",
      seniority: "INTERN" as const,
      remotePref: "HYBRID" as const,
      location: "Lyon, France",
      minYears: 0,
      salaryMin: 30000,
      salaryMax: 38000,
      languages: ["French", "English"],
      verticalId: interns.id,
      mustHaves: ["Figma"],
      niceToHaves: ["UX Design", "UI Design", "Prototyping", "Wireframing"],
    },
  ];

  const roles = [];
  for (const spec of roleSpecs) {
    const role = await db.role.create({
      data: {
        companyId: company.id,
        title: spec.title,
        description: spec.description,
        status: "OPEN",
        seniority: spec.seniority,
        remotePref: spec.remotePref,
        location: spec.location,
        minYears: spec.minYears,
        salaryMin: spec.salaryMin,
        salaryMax: spec.salaryMax,
        salaryCurrency: "EUR",
        languages: spec.languages,
        verticalId: spec.verticalId,
        requirements: {
          create: [
            ...spec.mustHaves.map((name) => ({ skillId: skillId(name), mustHave: true, weight: 2 })),
            ...spec.niceToHaves.map((name) => ({ skillId: skillId(name), mustHave: false, weight: 1 })),
          ],
        },
      },
    });
    roles.push(role);
  }

  // ------------------------------------------------------------ the loop

  console.log("Swipes, a match, and a conversation…");
  const pmRole = roles[0];
  const snRole = roles[1];
  const amina = created.find((c) => c.email === "amina@example.com")!;
  const tomas = created.find((c) => c.email === "tomas@example.com")!;
  const sofia = created.find((c) => c.email === "sofia@example.com")!;

  // Candidates who liked a role but the company hasn't reviewed yet.
  await db.swipe.createMany({
    data: [
      { actor: "CANDIDATE", direction: "RIGHT", candidateId: tomas.id, roleId: snRole.id },
      { actor: "CANDIDATE", direction: "RIGHT", candidateId: sofia.id, roleId: roles[3].id },
    ],
  });

  // A completed mutual match, with a conversation already going.
  await db.swipe.createMany({
    data: [
      { actor: "CANDIDATE", direction: "RIGHT", candidateId: amina.id, roleId: pmRole.id },
      { actor: "ROLE", direction: "RIGHT", candidateId: amina.id, roleId: pmRole.id },
    ],
  });

  const match = await db.match.create({
    data: {
      candidateId: amina.id,
      roleId: pmRole.id,
      scoreAtMatch: 88,
      conversation: { create: {} },
    },
    include: { conversation: true },
  });

  await db.message.createMany({
    data: [
      {
        conversationId: match.conversation!.id,
        senderId: recruiter.id,
        body: "Hi Amina, your payouts work at Northwind Payments is exactly the shape of what we are hiring for. Would you be up for a call this week?",
        createdAt: new Date(Date.now() - 2 * 3600_000),
      },
      {
        conversationId: match.conversation!.id,
        senderId: amina.userId,
        body: "Thanks for reaching out. Yes, Thursday or Friday afternoon both work. Is the hybrid split fixed at two days, or team by team?",
        createdAt: new Date(Date.now() - 1 * 3600_000),
      },
    ],
  });

  await db.pipelineCard.createMany({
    data: [
      { roleId: pmRole.id, candidateId: amina.id, stage: "CHATTING", shortlisted: true },
      { roleId: snRole.id, candidateId: tomas.id, stage: "NEW" },
    ],
  });

  await db.notification.createMany({
    data: [
      {
        userId: amina.userId,
        type: "NEW_MATCH",
        title: "It's a match with Northwind",
        body: "You and the Senior Product Manager role liked each other.",
        href: `/candidate/matches/${match.id}`,
      },
      // The real match flow notifies every active member, so the seed does
      // too, otherwise the owner account opens an empty bell.
      ...[owner.id, recruiter.id, viewer.id].flatMap((userId) => [
        {
          userId,
          type: "NEW_MATCH" as const,
          title: "New match on Senior Product Manager",
          body: "Amina Haddad matched with the role.",
          href: `/company/matches/${match.id}`,
        },
        {
          userId,
          type: "NEW_MESSAGE" as const,
          title: "Amina Haddad replied",
          body: "Thanks for reaching out. Yes, Thursday or Friday afternoon both work.",
          href: `/company/matches/${match.id}`,
        },
      ]),
    ],
  });

  await db.report.create({
    data: {
      reporterId: amina.userId,
      targetType: "Role",
      targetId: snRole.id,
      reason: "Misleading salary band",
      details: "The posted band doesn't match what was said in chat.",
    },
  });

  console.log(`
Seed complete.

  Sign in with:

    admin1 / ${DEMO_PASSWORD}    the recruiter. Owner of Northwind, full access.
    admin2 / ${DEMO_PASSWORD}    the candidate. Amina Haddad, boosted, already
                         matched with a conversation running.

  Supporting cast, all still on "${PASSWORD}":

    Candidates   tomas, wei (confidential), sofia, kofi, lea, marcus, priya
                 (all @example.com)
    Company      recruiter@northwind.com (Hiring manager), viewer@northwind.com (Observer)
    Platform     admin@jinder.app

  For one login per kind of person (owner, hiring lead, hiring manager,
  observer, a free plan owner and a candidate), run:

    npm run db:accounts
`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
