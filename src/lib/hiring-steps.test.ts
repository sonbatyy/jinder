import { test } from "node:test";
import assert from "node:assert/strict";
import { HIRING_STEPS, stageFor, stepOf } from "./hiring-steps";
import { PLANS, canSearchEveryone } from "./plans";
import { fitNote, monthlyTotal, planFits, recommendPlan } from "./onboarding";
import { roleAllowance } from "./role-limits";

test("every old six stage value still maps to one of the three steps", () => {
  const stages = ["NEW", "REVIEWING", "CHATTING", "INTERVIEW", "OFFER", "CLOSED"] as const;
  const keys = HIRING_STEPS.map((s) => s.key);
  for (const stage of stages) {
    assert.ok(keys.includes(stepOf(stage, false)), `${stage} has no step`);
  }
});

test("a match moves somebody to talking whatever the stored row says", () => {
  assert.equal(stepOf("NEW", true), "TALKING");
  assert.equal(stepOf("REVIEWING", true), "TALKING");
});

test("done stays done, because closing is a decision a person made", () => {
  assert.equal(stepOf("CLOSED", true), "DONE");
  assert.equal(stepOf("CLOSED", false), "DONE");
});

test("a step round trips through the stage it is stored as", () => {
  for (const step of HIRING_STEPS) {
    assert.equal(stepOf(stageFor(step.key), step.key === "TALKING"), step.key);
  }
});

test("one person hiring for one job stays on free", () => {
  assert.equal(recommendPlan(1, 1).id, "FREE");
  assert.equal(monthlyTotal(PLANS[0], 1), 0);
});

test("free cannot stretch, because it has no paid extra seat", () => {
  assert.equal(planFits(PLANS[0], 2, 1), false);
  assert.equal(planFits(PLANS[0], 1, 2), false);
  assert.equal(recommendPlan(2, 1).id, "STARTER");
});

test("a plan is recommended on whichever of seats and roles runs out first", () => {
  assert.equal(recommendPlan(3, 5).id, "GROWTH");
  assert.equal(recommendPlan(2, 40).id, "SCALE");
});

test("extra seats are added to the monthly price", () => {
  const starter = PLANS.find((p) => p.id === "STARTER")!;
  assert.equal(monthlyTotal(starter, starter.includedSeats), starter.priceMonthly);
  assert.equal(
    monthlyTotal(starter, starter.includedSeats + 2),
    starter.priceMonthly + 2 * starter.extraSeatPrice,
  );
});

test("the fit note says which limit was passed", () => {
  assert.match(fitNote(PLANS[0], 3, 1), /seat/i);
  assert.match(fitNote(PLANS[0], 1, 3), /role/i);
});

test("free runs one open role, and the second is refused", () => {
  assert.equal(roleAllowance("FREE", 0).atLimit, false);
  assert.equal(roleAllowance("FREE", 1).atLimit, true);
  assert.match(roleAllowance("FREE", 1).reason, /draft/i);
});

test("the allowance counts open roles against the plan, not drafts", () => {
  const starter = PLANS.find((p) => p.id === "STARTER")!;
  const cap = starter.includedRoles as number;
  assert.equal(roleAllowance("STARTER", cap - 1).remaining, 1);
  assert.equal(roleAllowance("STARTER", cap).atLimit, true);
  assert.equal(roleAllowance("GROWTH", cap).atLimit, false);
});

test("each paid plan is dearer and roomier than the one below it", () => {
  for (let i = 1; i < PLANS.length; i += 1) {
    const below = PLANS[i - 1];
    const above = PLANS[i];
    assert.ok(above.priceMonthly > below.priceMonthly, `${above.name} is not dearer than ${below.name}`);
    assert.ok(above.includedSeats > below.includedSeats, `${above.name} has no more seats`);
    const rooms = (p: typeof above) =>
      p.includedRoles === "unlimited" ? Infinity : p.includedRoles;
    assert.ok(rooms(above) > rooms(below), `${above.name} runs no more jobs`);
  }
});

test("searching outside your own queues is a paid capability", () => {
  assert.equal(canSearchEveryone("FREE"), false);
  assert.equal(canSearchEveryone("STARTER"), false);
  assert.equal(canSearchEveryone("GROWTH"), true);
  assert.equal(canSearchEveryone("SCALE"), true);
});

test("scale has no cap, so it is never at the limit", () => {
  assert.equal(roleAllowance("SCALE", 200).atLimit, false);
  assert.equal(roleAllowance("SCALE", 200).remaining, Infinity);
});
