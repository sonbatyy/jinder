/**
 * One password policy, checked in the browser and again on the server.
 *
 * Length is the rule that actually buys security, so it carries the most
 * weight, but a long password made of one repeated word is not strong and the
 * checks below say so. Nothing here is a secret, which is why it is a plain
 * module both sides import: the browser uses it to draw the meter while you
 * type, and every write path runs the same function again, because a check
 * only the browser performs is not a check.
 */

export const MIN_PASSWORD_LENGTH = 10;

export type RuleId = "length" | "case" | "number" | "symbol" | "personal" | "common";

export const PASSWORD_RULES: { id: RuleId; label: string }[] = [
  { id: "length", label: `At least ${MIN_PASSWORD_LENGTH} characters` },
  { id: "case", label: "An upper case and a lower case letter" },
  { id: "number", label: "A number" },
  { id: "symbol", label: "A symbol, like ! ? or #" },
  { id: "personal", label: "Nothing from your name or email" },
  { id: "common", label: "Not a password everybody already uses" },
];

/**
 * The passwords that turn up first in every credential stuffing list, plus the
 * ones this product invites by name. A short list stops the worst of it: the
 * pattern checks below catch the rest.
 */
const COMMON = new Set([
  "password", "password1", "password123", "passw0rd", "p@ssword", "p@ssw0rd",
  "123456", "1234567", "12345678", "123456789", "1234567890", "12345",
  "qwerty", "qwerty123", "qwertyuiop", "azerty", "azerty123",
  "letmein", "welcome", "welcome1", "admin", "admin123", "administrator",
  "iloveyou", "monkey", "dragon", "sunshine", "princess", "football",
  "abc123", "111111", "000000", "654321", "trustno1", "changeme",
  "rcrut", "rcrut123", "recruit", "recruit123", "tinder", "tinder123", "linkedin", "recruiter",
]);

const KEYBOARD_RUNS = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "azertyuiop", "qsdfghjklm", "1234567890"];

function stripped(value: string) {
  // Leetspeak is not a strategy, so p@ssw0rd is judged as password.
  return value
    .toLowerCase()
    .replace(/[@4]/g, "a")
    .replace(/[3]/g, "e")
    .replace(/[1!|]/g, "i")
    .replace(/[0]/g, "o")
    .replace(/[$5]/g, "s")
    .replace(/[7]/g, "t");
}

/** Words drawn from the person's own details, which a stranger can guess. */
function personalWords(context: { email?: string; name?: string }): string[] {
  const words: string[] = [];
  if (context.email) words.push(context.email.split("@")[0]);
  if (context.name) words.push(...context.name.split(/\s+/));
  return words
    .map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, ""))
    .filter((w) => w.length >= 4);
}

function looksLikeAPattern(value: string): boolean {
  const lower = value.toLowerCase();
  // One character, or one short block, repeated to pad the length out. Padding
  // counts even when something is bolted on the end, since AbcAbcAbcAbc1! is
  // one word typed four times and a flourish.
  for (let size = 1; size <= 4; size += 1) {
    for (let start = 0; start + size * 3 <= lower.length; start += 1) {
      const block = lower.slice(start, start + size);
      let repeats = 1;
      while (lower.startsWith(block, start + repeats * size)) repeats += 1;
      if (repeats >= 3 && repeats * size >= lower.length - 2) return true;
    }
  }
  // A run along the keyboard or the alphabet, forwards or backwards.
  for (const run of KEYBOARD_RUNS) {
    const back = [...run].reverse().join("");
    for (let i = 0; i + 4 <= run.length; i += 1) {
      if (lower.includes(run.slice(i, i + 5)) || lower.includes(back.slice(i, i + 5))) return true;
    }
  }
  return false;
}

export type PasswordCheck = {
  passed: Record<RuleId, boolean>;
  failed: RuleId[];
  /** 0 to 4, for the meter. */
  score: number;
  label: "Too weak" | "Weak" | "Fair" | "Good" | "Strong";
  /** The first thing to fix, phrased for a person. Null when it is acceptable. */
  problem: string | null;
};

export function checkPassword(
  value: string,
  context: { email?: string; name?: string } = {},
): PasswordCheck {
  const plain = stripped(value);
  const words = personalWords(context);

  const passed: Record<RuleId, boolean> = {
    length: value.length >= MIN_PASSWORD_LENGTH,
    case: /[a-z]/.test(value) && /[A-Z]/.test(value),
    number: /\d/.test(value),
    symbol: /[^A-Za-z0-9]/.test(value),
    personal: value.length > 0 && !words.some((w) => plain.includes(w)),
    common:
      value.length > 0 &&
      !COMMON.has(plain) &&
      ![...COMMON].some((c) => c.length >= 6 && plain.includes(c)) &&
      !looksLikeAPattern(value),
  };

  const failed = PASSWORD_RULES.map((r) => r.id).filter((id) => !passed[id]);

  // Length beyond the minimum counts for something, since it is the one thing
  // that reliably costs an attacker time.
  const met = PASSWORD_RULES.length - failed.length;
  let score = value.length === 0 ? 0 : Math.max(1, Math.round((met / PASSWORD_RULES.length) * 4));
  if (failed.length === 0) {
    // Only a password that would actually be accepted is allowed to read well,
    // and the top mark is reserved for one that is also long.
    score = value.length >= 16 ? 4 : 3;
  } else {
    // One unmet rule is one rejected password, whatever the other five say.
    score = Math.min(score, 2);
  }

  const label = (["Too weak", "Weak", "Fair", "Good", "Strong"] as const)[score];

  const messages: Record<RuleId, string> = {
    length: `Use at least ${MIN_PASSWORD_LENGTH} characters.`,
    case: "Mix upper and lower case letters.",
    number: "Add a number.",
    symbol: "Add a symbol, like ! ? or #.",
    personal: "Do not use your own name or email in your password.",
    common: "That is a password attackers try first. Pick something less predictable.",
  };

  return {
    passed,
    failed,
    score,
    label,
    problem: failed.length ? messages[failed[0]] : null,
  };
}

/** Server side gate. Returns the message to show, or null when it is fine. */
export function passwordProblem(value: string, context: { email?: string; name?: string } = {}) {
  return checkPassword(value, context).problem;
}
