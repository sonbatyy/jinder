import { EMPTY_CV, type CvParser, type ParsedCv, type ParsedExperience } from "./types";
import { SKILL_VOCABULARY } from "./vocabulary";

const SECTION_ALIASES: Record<string, string[]> = {
  experience: ["experience", "work experience", "employment", "professional experience", "career"],
  education: ["education", "academic", "studies", "qualifications"],
  skills: ["skills", "technical skills", "technologies", "tech stack", "competencies"],
  languages: ["languages", "language"],
  certifications: ["certifications", "certificates", "licenses", "accreditations"],
  summary: ["summary", "profile", "about", "objective", "bio"],
};

const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.]{2,}/;
const PHONE_RE = /(\+?\d[\d\s().-]{7,}\d)/;
const URL_RE = /\b((?:https?:\/\/|www\.)[^\s,;)]+)/gi;
const YEAR_RE = /\b(19|20)\d{2}\b/g;
const DATE_RANGE_RE =
  /((?:19|20)\d{2})\s*[-–—to]+\s*((?:19|20)\d{2}|present|current|now)/i;

const LANGUAGE_NAMES = [
  "english", "french", "german", "spanish", "italian", "portuguese", "dutch",
  "arabic", "hebrew", "russian", "polish", "turkish", "hindi", "urdu",
  "mandarin", "chinese", "japanese", "korean", "swedish", "norwegian", "danish",
];

function normaliseHeading(line: string) {
  const clean = line.replace(/[^a-zA-Z\s]/g, "").trim().toLowerCase();
  if (clean.length === 0 || clean.length > 32) return null;
  for (const [section, aliases] of Object.entries(SECTION_ALIASES)) {
    if (aliases.includes(clean)) return section;
  }
  return null;
}

/** Splits raw CV text into named sections plus a leading header block. */
function splitSections(text: string) {
  const lines = text.split(/\r?\n/);
  const sections: Record<string, string[]> = { header: [] };
  let current = "header";
  for (const line of lines) {
    const heading = normaliseHeading(line);
    if (heading) {
      current = heading;
      sections[current] ??= [];
      continue;
    }
    sections[current] ??= [];
    sections[current].push(line);
  }
  return sections;
}

function extractSkills(text: string): string[] {
  const haystack = text.toLowerCase();
  const found = new Set<string>();
  for (const skill of SKILL_VOCABULARY) {
    // Word-boundary match so "R" or "Go" don't fire on every sentence.
    const pattern = new RegExp(
      `(^|[^a-z0-9+#.])${skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9+#.]|$)`,
    );
    if (pattern.test(haystack)) found.add(skill);
  }
  return [...found];
}

function parseExperiences(lines: string[]): ParsedExperience[] {
  const out: ParsedExperience[] = [];
  let currentEntry: ParsedExperience | null = null;

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;

    const range = line.match(DATE_RANGE_RE);
    const bullet = /^[-•*·]/.test(line);

    if (range && !bullet) {
      if (currentEntry) out.push(currentEntry);
      // Example line: "Senior Engineer, Acme, Paris | 2020 to present"
      const withoutRange = line.replace(range[0], "").replace(/[|,]\s*$/, "").trim();
      const parts = withoutRange.split(/\s+[-–—@|]\s+|\s+at\s+/i).map((p) => p.trim()).filter(Boolean);
      const endRaw = range[2].toLowerCase();
      const current = ["present", "current", "now"].includes(endRaw);
      currentEntry = {
        title: parts[0] ?? withoutRange,
        company: parts[1] ?? "",
        startDate: `${range[1]}-01-01`,
        endDate: current ? null : `${endRaw}-12-31`,
        current,
        description: "",
      };
      continue;
    }

    if (currentEntry) {
      const text = line.replace(/^[-•*·]\s*/, "");
      currentEntry.description = currentEntry.description
        ? `${currentEntry.description}\n${text}`
        : text;
    }
  }
  if (currentEntry) out.push(currentEntry);
  return out.slice(0, 12);
}

function parseEducations(lines: string[]) {
  const out: ParsedCv["educations"] = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || /^[-•*·]/.test(line)) continue;
    const years = [...line.matchAll(YEAR_RE)].map((m) => Number(m[0]));
    const withoutYears = line.replace(YEAR_RE, "").replace(/[-–—,|]\s*$/, "").trim();
    const parts = withoutYears.split(/\s+[-–—,|]\s+|\s+at\s+/i).map((p) => p.trim()).filter(Boolean);
    if (parts.length === 0) continue;
    const degreeFirst = /bachelor|master|phd|msc|bsc|mba|engineer|diploma|degree/i.test(parts[0]);
    out.push({
      degree: degreeFirst ? parts[0] : (parts[1] ?? ""),
      school: degreeFirst ? (parts[1] ?? "") : parts[0],
      field: parts[2] ?? "",
      startYear: years.length > 1 ? years[0] : null,
      endYear: years.length > 0 ? years[years.length - 1] : null,
    });
  }
  return out.slice(0, 8);
}

function estimateYears(experiences: ParsedExperience[]) {
  if (experiences.length === 0) return null;
  const thisYear = new Date().getFullYear();
  let earliest = thisYear;
  for (const exp of experiences) {
    const y = exp.startDate ? Number(exp.startDate.slice(0, 4)) : thisYear;
    if (y < earliest) earliest = y;
  }
  return Math.max(0, thisYear - earliest);
}

/**
 * Regex and keyword CV parser. No network, no API key, so it is the default and the app
 * runs out of the box. Accuracy is intentionally modest; every field it
 * produces is presented to the candidate for review before saving (spec §3).
 */
export class HeuristicCvParser implements CvParser {
  readonly name = "heuristic";

  async parse(text: string): Promise<ParsedCv> {
    const sections = splitSections(text);
    const headerLines = (sections.header ?? []).map((l) => l.trim()).filter(Boolean);

    const email = text.match(EMAIL_RE)?.[0] ?? null;
    const phone = text.match(PHONE_RE)?.[0]?.trim() ?? null;

    const links = [...text.matchAll(URL_RE)].map((m) => {
      const url = m[1].startsWith("http") ? m[1] : `https://${m[1]}`;
      const host = url.replace(/^https?:\/\//, "").split("/")[0].replace(/^www\./, "");
      const label = host.includes("linkedin")
        ? "LinkedIn"
        : host.includes("github")
          ? "GitHub"
          : host.split(".")[0];
      return { label: label[0].toUpperCase() + label.slice(1), url };
    });

    // First non-contact header line is usually the name, the next the headline.
    const nameLine = headerLines.find(
      (l) => !EMAIL_RE.test(l) && !PHONE_RE.test(l) && l.split(/\s+/).length <= 5 && /[A-Za-z]/.test(l),
    );
    const headline =
      headerLines.find(
        (l) => l !== nameLine && !EMAIL_RE.test(l) && !PHONE_RE.test(l) && l.length > 8 && l.length < 90,
      ) ?? null;

    const locationLine = headerLines.find((l) =>
      /,\s*[A-Z]{2,}$|\b(paris|london|berlin|madrid|amsterdam|dublin|lisbon|remote|cairo|dubai|new york|san francisco)\b/i.test(l),
    );

    const summary = (sections.summary ?? []).join(" ").trim();
    const skills = extractSkills(text);
    const languages = LANGUAGE_NAMES.filter((l) =>
      new RegExp(`\\b${l}\\b`, "i").test((sections.languages ?? []).join(" ")),
    ).map((l) => l[0].toUpperCase() + l.slice(1));

    const certifications = (sections.certifications ?? [])
      .map((l) => l.replace(/^[-•*·]\s*/, "").trim())
      .filter((l) => l.length > 3)
      .slice(0, 10);

    const experiences = parseExperiences(sections.experience ?? []);
    const educations = parseEducations(sections.education ?? []);

    return {
      ...EMPTY_CV,
      fullName: nameLine ?? null,
      headline,
      email,
      phone,
      location: locationLine ?? null,
      bio: summary.length > 20 ? summary.slice(0, 600) : null,
      skills,
      languages,
      certifications,
      links: links.slice(0, 6),
      experiences,
      educations,
      yearsExperience: estimateYears(experiences),
    };
  }
}
