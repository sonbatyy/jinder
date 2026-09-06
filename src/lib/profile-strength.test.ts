import { test } from "node:test";
import assert from "node:assert/strict";
import { computeStrength, MIN_STRENGTH_TO_MATCH, type StrengthInput } from "./profile-strength";

const EMPTY: StrengthInput = {
  headline: "",
  bio: "",
  hasPhoto: false,
  location: "",
  seniority: null,
  salaryMin: null,
  desiredRoles: [],
  skillCount: 0,
  experienceCount: 0,
  educationCount: 0,
  certificationCount: 0,
  languageCount: 0,
  linkCount: 0,
};

/** The smallest edit that satisfies each rule, keyed the way the rules are. */
const SATISFY: Record<string, Partial<StrengthInput>> = {
  headline: { headline: "Frontend engineer" },
  bio: { bio: "x".repeat(80) },
  photo: { hasPhoto: true },
  location: { location: "Cairo, Egypt" },
  seniority: { seniority: "MID" },
  salary: { salaryMin: 40_000 },
  desiredRoles: { desiredRoles: ["Frontend Engineer"] },
  skills3: { skillCount: 3 },
  skills6: { skillCount: 6 },
  experience: { experienceCount: 1 },
  education: { educationCount: 1 },
  certs: { certificationCount: 1 },
  languages: { languageCount: 1 },
  links: { linkCount: 1 },
};

test("an empty profile scores zero and lists everything as missing", () => {
  const s = computeStrength(EMPTY);
  assert.equal(s.score, 0);
  assert.equal(s.matchable, false);
  assert.equal(s.missing.length, Object.keys(SATISFY).length);
});

test("every rule the profile page offers actually adds its points", () => {
  const base = computeStrength(EMPTY);
  for (const [key, patch] of Object.entries(SATISFY)) {
    const rule = base.missing.find((m) => m.key === key);
    assert.ok(rule, `${key} is not a rule`);
    const after = computeStrength({ ...EMPTY, ...patch });
    const gained = after.score - base.score;
    // skills6 implies skills3, so satisfying it earns both.
    const expected = key === "skills6" ? rule.points + 12 : rule.points;
    assert.equal(gained, expected, `${key} gave ${gained}, not ${expected}`);
  }
});

test("a rule that is met stops being listed as missing", () => {
  for (const [key, patch] of Object.entries(SATISFY)) {
    const after = computeStrength({ ...EMPTY, ...patch });
    assert.ok(
      !after.missing.some((m) => m.key === key),
      `${key} is still listed as missing after being satisfied`,
    );
  }
});

test("satisfying every rule reaches exactly 100", () => {
  const full = computeStrength(
    Object.values(SATISFY).reduce<StrengthInput>((acc, patch) => ({ ...acc, ...patch }), EMPTY),
  );
  assert.equal(full.score, 100);
  assert.equal(full.missing.length, 0);
  assert.equal(full.matchable, true);
});

test("uploading a photo counts, which is the only way to add one", () => {
  const before = computeStrength(EMPTY).score;
  const after = computeStrength({ ...EMPTY, hasPhoto: true }).score;
  assert.equal(after - before, 8);
});

test("the matching threshold is reachable without the optional extras", () => {
  const realistic = computeStrength({
    ...EMPTY,
    headline: "Frontend engineer",
    bio: "x".repeat(80),
    location: "Lisbon, Portugal",
    seniority: "MID",
    skillCount: 6,
    experienceCount: 1,
  });
  assert.ok(realistic.score >= MIN_STRENGTH_TO_MATCH, `only reached ${realistic.score}`);
});
