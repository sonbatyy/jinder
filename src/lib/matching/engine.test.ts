/**
 * Engine tests. Run with `npm test` (node:test via tsx, no extra framework).
 *
 * These pin the properties the product depends on: must haves are gating but
 * never reject anyone automaticallying, scores stay explainable, and nothing silently drops.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { ELIGIBILITY_THRESHOLD, WEIGHTS, scoreMatch } from "./engine";
import type { CandidateInput, RoleInput } from "./types";

const skill = (id: string, name: string, level: CandidateInput["skills"][number]["level"] = "ADVANCED") => ({
  skillId: id,
  name,
  level,
  years: 4,
});

const baseCandidate = (over: Partial<CandidateInput> = {}): CandidateInput => ({
  id: "c1",
  seniority: "SENIOR",
  remotePref: "HYBRID",
  location: "Paris, France",
  salaryMin: 70000,
  salaryMax: 90000,
  salaryCurrency: "EUR",
  desiredRoles: ["Backend Engineer"],
  industries: [],
  yearsExperience: 8,
  skills: [skill("s-java", "Java"), skill("s-k8s", "Kubernetes")],
  languages: ["English"],
  strengthScore: 80,
  boostActive: false,
  ...over,
});

const baseRole = (over: Partial<RoleInput> = {}): RoleInput => ({
  id: "r1",
  title: "Backend Engineer",
  kind: "ROLE",
  seniority: "SENIOR",
  remotePref: "HYBRID",
  location: "Paris, France",
  salaryMin: 70000,
  salaryMax: 90000,
  salaryCurrency: "EUR",
  minYears: 5,
  languages: ["English"],
  industry: "Fintech",
  requirements: [
    { skillId: "s-java", name: "Java", mustHave: true, minLevel: "ADVANCED", weight: 2 },
    { skillId: "s-k8s", name: "Kubernetes", mustHave: true, minLevel: "INTERMEDIATE", weight: 2 },
  ],
  ...over,
});

test("weights sum to 100 so a raw score is already a percentage", () => {
  const total = Object.values(WEIGHTS).reduce((a, b) => a + b, 0);
  assert.equal(total, 100);
});

test("a candidate meeting every requirement scores at the top and is eligible", () => {
  const result = scoreMatch(baseCandidate(), baseRole());
  assert.equal(result.score, 100);
  assert.equal(result.eligible, true);
  assert.deepEqual(result.blockers, []);
});

test("a missing must have is reported as a blocker, not a rejection", () => {
  const result = scoreMatch(
    baseCandidate({ skills: [skill("s-java", "Java")] }),
    baseRole(),
  );
  assert.deepEqual(result.blockers, ["Kubernetes"]);
  // Still scored and still surfaced. Eligibility only affects the default queue.
  assert.equal(result.eligible, false);
  assert.ok(result.score > 0, "a blocked candidate keeps a real score");
  assert.ok(result.breakdown.length > 0, "a blocked candidate keeps an explanation");
});

test("scores are fully attributable to named dimensions", () => {
  const result = scoreMatch(baseCandidate(), baseRole());
  const summed = result.breakdown.reduce((sum, d) => sum + d.earned, 0);
  assert.equal(Math.round(summed), result.score);
  for (const d of result.breakdown) {
    assert.ok(d.detail.length > 0, `${d.dimension} must explain itself`);
    assert.ok(d.earned <= d.max, `${d.dimension} cannot exceed its weight`);
  }
});

test("a level shortfall scores partially and names the gap", () => {
  const result = scoreMatch(
    baseCandidate({ skills: [skill("s-java", "Java", "BEGINNER"), skill("s-k8s", "Kubernetes")] }),
    baseRole(),
  );
  const skills = result.breakdown.find((d) => d.dimension === "skills")!;
  assert.ok(skills.earned > 0 && skills.earned < skills.max);
  assert.ok(skills.gaps.some((g) => g.includes("Java")));
});

test("seniority distance decays and is never negative", () => {
  const exact = scoreMatch(baseCandidate({ seniority: "SENIOR" }), baseRole());
  const oneOff = scoreMatch(baseCandidate({ seniority: "MID" }), baseRole());
  const farOff = scoreMatch(baseCandidate({ seniority: "INTERN" }), baseRole());
  const at = (r: typeof exact) => r.breakdown.find((d) => d.dimension === "seniority")!.earned;

  assert.ok(at(exact) > at(oneOff));
  assert.ok(at(oneOff) > at(farOff));
  assert.ok(at(farOff) >= 0);
});

test("a remote role fits any candidate's work style", () => {
  const result = scoreMatch(
    baseCandidate({ remotePref: "ONSITE", location: "Lisbon, Portugal" }),
    baseRole({ remotePref: "REMOTE", location: "Remote (EU)" }),
  );
  const location = result.breakdown.find((d) => d.dimension === "location")!;
  assert.equal(location.earned, location.max);
});

test("salary just under expectation is a soft miss, far under is a hard one", () => {
  const soft = scoreMatch(baseCandidate({ salaryMin: 80000 }), baseRole({ salaryMax: 72000 }));
  const hard = scoreMatch(baseCandidate({ salaryMin: 80000 }), baseRole({ salaryMax: 40000 }));
  const at = (r: typeof soft) => r.breakdown.find((d) => d.dimension === "compensation")!.earned;

  assert.ok(at(soft) > 0);
  assert.equal(at(hard), 0);
});

test("two different currencies are not compared, they score neutral", () => {
  const result = scoreMatch(
    baseCandidate({ salaryMin: 900000, salaryCurrency: "EGP" }),
    baseRole({ salaryMax: 72000, salaryCurrency: "EUR" }),
  );
  const comp = result.breakdown.find((d) => d.dimension === "compensation")!;
  // Naively compared, 900000 against 72000 would look like a huge miss.
  assert.ok(comp.earned > 0, "a currency mismatch must not be scored as a shortfall");
  assert.match(comp.detail, /not compared/);
});

test("a browse account has no bar, so everyone is eligible", () => {
  const result = scoreMatch(
    baseCandidate({ skills: [], yearsExperience: 0, seniority: "INTERN" }),
    baseRole({ kind: "BROWSE", requirements: [], minYears: 0 }),
  );
  assert.equal(result.eligible, true);
});

test("scores stay inside 0-100 for a total mismatch", () => {
  const result = scoreMatch(
    baseCandidate({
      skills: [],
      yearsExperience: 0,
      seniority: "INTERN",
      remotePref: "ONSITE",
      location: "Auckland, New Zealand",
      salaryMin: 500000,
      languages: ["Maori"],
    }),
    baseRole(),
  );
  assert.ok(result.score >= 0 && result.score <= 100);
  assert.ok(result.score < ELIGIBILITY_THRESHOLD);
});
