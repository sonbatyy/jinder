import { test } from "node:test";
import assert from "node:assert/strict";
import { boostState } from "./boost";
import { referralProgress } from "./referral-math";
import { BOOST_BENEFITS } from "./boost-benefits";

const inDays = (n: number) => new Date(Date.now() + n * 86_400_000);

test("boost off is off", () => {
  assert.equal(boostState({ boostActive: false, boostUntil: null }).active, false);
});

test("an expired boost reads as off, whatever the flag says", () => {
  const state = boostState({ boostActive: true, boostUntil: inDays(-1) });
  assert.equal(state.active, false);
  assert.equal(state.daysLeft, 0);
  assert.equal(state.until, null);
});

test("days left counts up from the expiry, not from when it started", () => {
  assert.equal(boostState({ boostActive: true, boostUntil: inDays(12) }).daysLeft, 12);
  assert.equal(boostState({ boostActive: true, boostUntil: inDays(0.4) }).daysLeft, 1);
});

test("a boost with no expiry is on and has nothing to count down", () => {
  const state = boostState({ boostActive: true, boostUntil: null });
  assert.equal(state.active, true);
  assert.equal(state.daysLeft, 0);
});

test("a referral needs the referred profile at the matching threshold", () => {
  assert.equal(referralProgress(0).qualified, false);
  assert.equal(referralProgress(0).remaining, 50);
  assert.equal(referralProgress(49).qualified, false);
  assert.equal(referralProgress(50).qualified, true);
  assert.equal(referralProgress(88).remaining, 0);
});

test("every listed Boost benefit is an actual difference, not a restatement", () => {
  assert.ok(BOOST_BENEFITS.length >= 3);
  for (const b of BOOST_BENEFITS) {
    assert.notEqual(b.free, b.boosted, `${b.title} says the same thing either way`);
    assert.ok(b.free.trim().length > 0, `${b.title} has no free line`);
    assert.ok(b.boosted.trim().length > 0, `${b.title} has no boosted line`);
  }
});
