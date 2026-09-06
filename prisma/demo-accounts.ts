/**
 * One login per kind of person, so every part of the product can be looked at
 * without editing the database by hand.
 *
 * Additive and safe to run repeatedly: it only creates what is missing and
 * never touches the demo data around it. `npm run db:accounts`.
 *
 * These are deliberately short usernames rather than addresses, because login
 * accepts either and nobody wants to type viewer@northwind.com to check a
 * permission.
 */
import { PrismaClient, type CompanyRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import { computeStrength } from "../src/lib/profile-strength";

const db = new PrismaClient();

export const DEMO_LOGIN_PASSWORD = "admin";

type CompanySeat = {
  username: string;
  title: string;
  role: CompanyRole;
  /** Which demo company they belong to. */
  company: "growth" | "free";
};

const SEATS: CompanySeat[] = [
  { username: "owner", title: "Jordan Reyes", role: "OWNER", company: "growth" },
  { username: "lead", title: "Priya Nair", role: "HIRING_LEAD", company: "growth" },
  { username: "manager", title: "Sam Okafor", role: "HIRING_MANAGER", company: "growth" },
  { username: "observer", title: "Robin Vance", role: "OBSERVER", company: "growth" },
  { username: "freeowner", title: "Alex Duval", role: "OWNER", company: "free" },
];

async function userFor(username: string, type: "COMPANY" | "CANDIDATE", hash: string) {
  const existing = await db.user.findUnique({ where: { email: username } });
  if (existing) return existing;
  return db.user.create({
    data: {
      email: username,
      passwordHash: hash,
      type,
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
}

/** A company on the free plan, so the one open role cap can actually be seen. */
async function freeCompany() {
  const existing = await db.company.findUnique({ where: { slug: "harbour-lane" } });
  if (existing) return existing;

  const company = await db.company.create({
    data: {
      name: "Harbour Lane",
      slug: "harbour-lane",
      website: "https://harbourlane.example",
      industry: "Design studio",
      sizeLabel: "6 people",
      description:
        "A six person studio making brand and product design for people who care about the details. One hire at a time, and we take our time over it.",
      culture: "Four day week, and nobody is expected to answer anything on a Friday.",
      benefits: ["Four day week", "Studio in the old harbour", "Every tool you ask for"],
      plan: "FREE",
      seatsPurchased: 1,
      subscription: { create: { plan: "FREE", seats: 1 } },
      roles: {
        create: [
          {
            kind: "BROWSE",
            title: "Open browse",
            status: "OPEN",
            description: "No requirements set, so it sees every eligible candidate.",
          },
          {
            kind: "ROLE",
            title: "Product Designer",
            status: "OPEN",
            description:
              "One designer, working directly with the two founders on brand and product from the same desk.",
            seniority: "MID",
            workType: "FULL_TIME",
            location: "Lisbon, Portugal",
            remotePref: "HYBRID",
            salaryMin: 45000,
            salaryMax: 60000,
            salaryCurrency: "EUR",
            minYears: 3,
          },
          {
            kind: "ROLE",
            title: "Frontend Engineer",
            status: "DRAFT",
            description: "Written down for later. Drafts cost nothing on the free plan.",
          },
        ],
      },
    },
  });
  return company;
}

async function main() {
  const hash = await bcrypt.hash(DEMO_LOGIN_PASSWORD, 10);

  const growth = await db.company.findFirst({ where: { slug: "northwind" } });
  if (!growth) {
    console.error("No Northwind company found. Run `npm run db:seed` first.");
    process.exit(1);
  }
  const free = await freeCompany();

  console.log("Company logins…");
  for (const seat of SEATS) {
    const company = seat.company === "growth" ? growth : free;
    const user = await userFor(seat.username, "COMPANY", hash);

    const membership = await db.companyMember.findFirst({
      where: { companyId: company.id, userId: user.id },
    });
    if (membership) {
      await db.companyMember.update({
        where: { id: membership.id },
        data: { role: seat.role, title: seat.title, active: true, joinedAt: membership.joinedAt ?? new Date() },
      });
    } else {
      await db.companyMember.create({
        data: {
          companyId: company.id,
          userId: user.id,
          role: seat.role,
          title: seat.title,
          joinedAt: new Date(),
        },
      });
    }
    console.log(`  ${seat.username.padEnd(10)} ${seat.role.toLowerCase().replace("_", " ")} at ${company.name}`);
  }

  // Seats have to cover everybody, or the team page reads as over capacity.
  const growthSeats = await db.companyMember.count({ where: { companyId: growth.id, active: true } });
  if (growth.seatsPurchased < growthSeats) {
    await db.company.update({ where: { id: growth.id }, data: { seatsPurchased: growthSeats } });
    await db.subscription.updateMany({ where: { companyId: growth.id }, data: { seats: growthSeats } });
  }

  console.log("Candidate login…");
  const candidateUser = await userFor("candidate", "CANDIDATE", hash);
  const existingProfile = await db.candidateProfile.findUnique({ where: { userId: candidateUser.id } });
  if (!existingProfile) {
    const profile = await db.candidateProfile.create({
      data: {
        userId: candidateUser.id,
        fullName: "Noor Bakri",
        headline: "Frontend engineer · design systems and accessibility",
        bio: "Six years on product teams, most of it making component libraries other people actually enjoy using. I care about the boring parts: focus order, empty states, and what happens on a slow connection.",
        location: "Lisbon, Portugal",
        countryCode: "PT",
        availability: "ACTIVELY_LOOKING",
        remotePref: "HYBRID",
        salaryMin: 55000,
        salaryMax: 72000,
        salaryCurrency: "EUR",
        seniority: "MID",
        desiredRoles: ["Frontend Engineer"],
        workTypes: ["FULL_TIME", "CONTRACT"],
        referralCode: "NOORDEMO",
        experiences: {
          create: [
            {
              title: "Frontend Engineer",
              company: "Vela",
              location: "Lisbon, Portugal",
              startDate: new Date("2022-03-01"),
              current: true,
              description: "Own the design system used by four product teams.",
              sortIndex: 0,
            },
            {
              title: "Junior Frontend Engineer",
              company: "Marca",
              location: "Porto, Portugal",
              startDate: new Date("2019-09-01"),
              endDate: new Date("2022-02-01"),
              current: false,
              description: "Marketing site and the first component library.",
              sortIndex: 1,
            },
          ],
        },
        educations: {
          create: [
            { school: "Universidade do Porto", degree: "BSc Computer Science", field: "", endYear: 2019, sortIndex: 0 },
          ],
        },
        languages: {
          create: [
            { name: "Portuguese", level: "NATIVE" },
            { name: "English", level: "C1" },
          ],
        },
      },
    });

    const skills = ["TypeScript", "React", "Next.js", "Design Systems", "Accessibility", "Tailwind CSS", "Testing"];
    for (const [i, name] of skills.entries()) {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const skill = await db.skill.upsert({ where: { slug }, create: { name, slug }, update: {} });
      await db.candidateSkill.create({
        data: { profileId: profile.id, skillId: skill.id, level: i < 4 ? "ADVANCED" : "INTERMEDIATE", years: 5 - i },
      });
    }

    const counts = await db.candidateProfile.findUniqueOrThrow({
      where: { id: profile.id },
      include: { _count: { select: { skills: true, experiences: true, educations: true, certifications: true, languages: true, links: true } } },
    });
    const { score } = computeStrength({
      headline: profile.headline,
      bio: profile.bio,
      location: profile.location,
      hasPhoto: !!profile.photoUrl,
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
  }
  console.log("  candidate   Noor Bakri, frontend engineer, actively looking");

  console.log(`
Ready. Every one of these signs in with the password "${DEMO_LOGIN_PASSWORD}":

  owner       Owner of Northwind. Billing, seats, the team, everything.
  lead        Hiring lead at Northwind. Everything except billing.
  manager     Hiring manager at Northwind. Works roles and candidates only.
  observer    Observer at Northwind. Can look, cannot act. Try opening billing.
  freeowner   Owner of Harbour Lane, on the free plan. One open role, one seat.
  candidate   Noor Bakri, a candidate who is actively looking.

  The two originals still work as well: admin1 (owner) and admin2 (candidate).
`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
