import Link from "next/link";
import { formatSalary } from "@/lib/currencies";
import { Avatar, Badge, Card, ScoreRing } from "@/components/ui";
import { MatchExplanation } from "@/components/match-explanation";
import type { MatchScore } from "@/lib/matching/types";
import type { PublicCandidate } from "@/lib/queries";

/**
 * The recruiter-facing candidate card. Everything on it is either a stated
 * fact from the profile or an attributable part of the score. There is no opaque
 * "fit" signal.
 */
export function CandidateCard({
  candidate,
  score,
  href,
  badges,
  actions,
  expanded = false,
  showScore = true,
}: {
  candidate: PublicCandidate;
  score: MatchScore;
  href?: string;
  badges?: React.ReactNode;
  actions?: React.ReactNode;
  expanded?: boolean;
  /** Hidden on browse, where there is no role to score against. */
  showScore?: boolean;
}) {
  const salary = formatSalary(candidate.salaryMin, candidate.salaryMax, candidate.salaryCurrency);

  const heading = (
    <div className="flex items-start gap-4">
      <Avatar name={candidate.displayName} src={candidate.photoUrl} size={52} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate font-semibold">{candidate.displayName}</p>
          {candidate.confidential && !candidate.revealed ? (
            <Badge tone="neutral" title="Identity revealed on match">
              confidential
            </Badge>
          ) : null}
          {badges}
        </div>
        <p className="truncate text-sm text-muted">{candidate.headline || "No headline yet"}</p>
        <p className="mt-0.5 truncate text-sm text-faint">
          {[candidate.location, candidate.remotePref.toLowerCase(), salary].filter(Boolean).join(" · ")}
        </p>
      </div>
      {showScore ? <ScoreRing score={score.score} size={52} /> : null}
    </div>
  );

  return (
    <Card className="overflow-hidden">
      <div className="p-5">
        {href ? (
          <Link href={href} className="block">
            {heading}
          </Link>
        ) : (
          heading
        )}

        <div className="mt-4 flex flex-wrap gap-1.5">
          {candidate.skills.slice(0, expanded ? 40 : 10).map((s) => (
            <Badge key={s.name} tone="accent">
              {s.name}
            </Badge>
          ))}
          {!expanded && candidate.skills.length > 10 ? (
            <Badge>+{candidate.skills.length - 10} more</Badge>
          ) : null}
        </div>

        {expanded ? (
          <div className="mt-5 space-y-5">
            {candidate.bio ? (
              <p className="text-sm leading-relaxed text-muted">{candidate.bio}</p>
            ) : null}

            <Section title="Experience">
              <ul className="space-y-3">
                {candidate.experiences.map((e, i) => (
                  <li key={i}>
                    <p className="text-sm font-medium">
                      {e.title} · <span className="text-muted">{e.company}</span>
                    </p>
                    <p className="text-xs text-faint">
                      {e.startDate.getFullYear()} to {e.current ? "present" : (e.endDate?.getFullYear() ?? "now")}
                    </p>
                    {e.description ? (
                      <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-muted">
                        {e.description}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </Section>

            {candidate.educations.length ? (
              <Section title="Education">
                <ul className="space-y-1 text-sm">
                  {candidate.educations.map((e, i) => (
                    <li key={i}>
                      <span className="font-medium">{e.degree || "Studies"}</span> · {e.school}
                      {e.endYear ? <span className="text-faint"> ({e.endYear})</span> : null}
                    </li>
                  ))}
                </ul>
              </Section>
            ) : null}

            {candidate.certifications.length ? (
              <Section title="Certifications">
                <div className="flex flex-wrap gap-1.5">
                  {candidate.certifications.map((c) => (
                    <Badge key={c.name} tone={c.verified ? "ok" : "neutral"}>
                      {c.verified ? "✓ " : ""}
                      {c.name}
                    </Badge>
                  ))}
                </div>
              </Section>
            ) : null}

            {candidate.languages.length ? (
              <Section title="Languages">
                <p className="text-sm text-muted">
                  {candidate.languages.map((l) => `${l.name} (${l.level})`).join(", ")}
                </p>
              </Section>
            ) : null}

            {candidate.linkedinUrl || candidate.links.length ? (
              <Section title="Links">
                <ul className="flex flex-wrap gap-3 text-sm">
                  {candidate.linkedinUrl ? (
                    <li>
                      <a
                        href={candidate.linkedinUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="font-medium text-accent hover:underline"
                      >
                        LinkedIn
                      </a>
                    </li>
                  ) : null}
                  {candidate.links.map((l) => (
                    <li key={l.url}>
                      <a
                        href={l.url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="text-accent hover:underline"
                      >
                        {l.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </Section>
            ) : null}
          </div>
        ) : null}

        {showScore ? (
          <div className="mt-4 rounded-xl bg-surface-2 p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-faint">
              {expanded ? "How this score is built" : "What fits, and what does not"}
            </p>
            <div className="mt-2.5">
              <MatchExplanation score={score} variant={expanded ? "full" : "summary"} />
            </div>
          </div>
        ) : null}
      </div>

      {actions ? <div className="border-t border-border p-4">{actions}</div> : null}
    </Card>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-faint">{title}</p>
      {children}
    </div>
  );
}
