import { test } from "node:test";
import assert from "node:assert/strict";
import { MIN_PASSWORD_LENGTH, checkPassword, passwordProblem } from "./password";

test("an empty box scores zero and says what is missing", () => {
  const c = checkPassword("");
  assert.equal(c.score, 0);
  assert.ok(c.problem);
});

test("the old eight character minimum no longer passes", () => {
  assert.ok(passwordProblem("Abcd123!"));
  assert.equal(MIN_PASSWORD_LENGTH, 10);
});

test("a password meeting every rule is accepted", () => {
  assert.equal(passwordProblem("Harbour-Lamp-42"), null);
});

test("length alone is not strength, so a repeated block is refused", () => {
  assert.ok(passwordProblem("AbcAbcAbcAbc1!"));
});

test("the passwords attackers try first are refused whatever the casing", () => {
  for (const bad of ["Password123!", "Qwerty123456!", "Letmein12345!"]) {
    assert.ok(passwordProblem(bad), `${bad} should be refused`);
  }
});

test("leetspeak does not disguise a common password", () => {
  assert.ok(passwordProblem("P@ssw0rd123!"));
});

test("a keyboard run is refused even when it satisfies the character rules", () => {
  assert.ok(passwordProblem("Qwertyuiop1!"));
});

test("your own name and email cannot become your password", () => {
  const context = { email: "amina.haddad@example.com", name: "Amina Haddad" };
  assert.ok(passwordProblem("Amina-Haddad-99!", context));
  assert.ok(passwordProblem("Haddad-Winter-7!", context));
  assert.equal(passwordProblem("Winter-Kettle-7!", context), null);
});

test("somebody else's name is fine, only your own is not", () => {
  assert.equal(passwordProblem("Amina-Winter-99!", { name: "Jordan Reyes" }), null);
});

test("a long passphrase that clears everything scores full marks", () => {
  const c = checkPassword("Copper-Lantern-Verse-8!");
  assert.equal(c.problem, null);
  assert.equal(c.score, 4);
  assert.equal(c.label, "Strong");
});

test("clearing every rule without the length still reads as Good, not Strong", () => {
  const c = checkPassword("Harbour-La1!");
  assert.equal(c.problem, null);
  assert.equal(c.label, "Good");
});

test("a password that would be rejected never reads better than Fair", () => {
  for (const bad of ["Password123!", "abcdefghij", "Sh0rt!"]) {
    const c = checkPassword(bad);
    assert.ok(c.problem, `${bad} should be rejected`);
    assert.ok(c.score <= 2, `${bad} scored ${c.score}`);
  }
});
