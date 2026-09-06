/**
 * Recompute every candidate's stored strength score.
 *
 * The stored score gates matching, the referral reward and the discover deck,
 * and it was being computed from a photoUrl column nothing writes to any more,
 * so anybody who had uploaded a photo was carrying a score eight points below
 * the one their own profile page showed them. Run after changing a rule.
 *
 * npm run db:rescore
 */
import { PrismaClient } from "@prisma/client";
import { computeStrength } from "../src/lib/profile-strength";

const db = new PrismaClient();

async function main() {
  const profiles = await db.candidateProfile.findMany({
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
      documents: { where: { kind: "PHOTO" }, select: { id: true }, take: 1 },
    },
  });

  let changed = 0;
  for (const p of profiles) {
    const { score } = computeStrength({
      headline: p.headline,
      bio: p.bio,
      hasPhoto: p.documents.length > 0 || !!p.photoUrl,
      location: p.location,
      seniority: p.seniority,
      salaryMin: p.salaryMin,
      desiredRoles: p.desiredRoles,
      skillCount: p._count.skills,
      experienceCount: p._count.experiences,
      educationCount: p._count.educations,
      certificationCount: p._count.certifications,
      languageCount: p._count.languages,
      linkCount: p._count.links,
    });
    if (score === p.strengthScore) continue;
    await db.candidateProfile.update({ where: { id: p.id }, data: { strengthScore: score } });
    console.log(`  ${p.fullName.padEnd(24)} ${p.strengthScore}% → ${score}%`);
    changed += 1;
  }

  console.log(`\n${changed} of ${profiles.length} profiles rescored.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
