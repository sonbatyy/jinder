import Link from "next/link";
import { CompanySubnav } from "@/components/company-subnav";
import { Card, PageHeader } from "@/components/ui";

/**
 * What a company page looks like when your role cannot open it.
 *
 * The nav, the heading and a way onward all stay, because a permission you do
 * not have is a normal fact about your account, not an error. A bare notice on
 * an empty page reads as something broken, and sends people looking for a bug
 * that is not there.
 */
export function NoAccess({
  title,
  body,
  role,
}: {
  title: string;
  body: string;
  /** The label of the role the person actually has, so the page names it. */
  role: string;
}) {
  return (
    <div className="space-y-6">
      <CompanySubnav />
      <PageHeader title={title} description={`You are signed in as ${role}.`} />

      <Card className="p-6">
        <p className="max-w-2xl leading-relaxed text-muted">{body}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/company/browse"
            className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-[var(--brand-text)]"
          >
            Find candidates
          </Link>
          <Link
            href="/company/team"
            className="rounded-full border border-border-strong px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-surface-2"
          >
            See who can do what
          </Link>
        </div>
        <p className="mt-4 text-sm text-faint">
          If this is wrong, the owner of the account can change your access on the team page.
        </p>
      </Card>
    </div>
  );
}
