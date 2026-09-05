"use client";

import { useActionState } from "react";
import { clsx } from "clsx";
import { uploadDocument, deleteDocument, type ActionState } from "../actions";
import { Alert, Button, Card, CardHeader } from "@/components/ui";
import { Icon } from "@/components/icons";

const initial: ActionState = {};

export type StoredDoc = {
  id: string;
  kind: string;
  fileName: string;
  size: number;
  createdAt: string;
};

function kb(bytes: number) {
  return bytes < 1e6 ? `${Math.round(bytes / 1000)} KB` : `${(bytes / 1e6).toFixed(1)} MB`;
}

/**
 * Photo and CV, at the top of the profile because they are the first two
 * things a recruiter looks at. Both are real uploads: the CV is stored as the
 * file the candidate chose, not parsed into fields and discarded.
 */
export function ProfileUploads({
  photo,
  cv,
  certificates,
  fullName,
}: {
  photo: StoredDoc | null;
  cv: StoredDoc | null;
  certificates: StoredDoc[];
  fullName: string;
}) {
  const [state, action, pending] = useActionState(uploadDocument, initial);

  const initials = fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <Card>
      <CardHeader
        title="Photo and documents"
        description="The first things a recruiter sees. Your CV stays attached as the file you uploaded."
      />
      <div className="space-y-6 p-5">
        {state.error ? <Alert tone="danger">{state.error}</Alert> : null}
        {state.ok ? <Alert tone="ok">{state.ok}</Alert> : null}

        {/* photo */}
        <div className="flex flex-wrap items-center gap-5">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/api/documents/${photo.id}`}
              alt=""
              className="size-24 shrink-0 rounded-full border border-border object-cover"
            />
          ) : (
            <span className="grid size-24 shrink-0 place-items-center rounded-full bg-surface-2 text-2xl font-semibold text-muted">
              {initials || "?"}
            </span>
          )}

          <form action={action} className="min-w-0 flex-1">
            <input type="hidden" name="kind" value="PHOTO" />
            <p className="font-medium">Profile photo</p>
            <p className="mt-0.5 text-sm text-muted">
              JPEG, PNG or WebP, up to 5 MB. Hidden from recruiters while confidential mode is on.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                type="file"
                name="file"
                accept="image/jpeg,image/png,image/webp"
                required
                className="max-w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-surface-2 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-text"
              />
              <Button type="submit" size="sm" disabled={pending}>
                {photo ? "Replace" : "Upload"}
              </Button>
            </div>
          </form>
        </div>

        {/* cv */}
        <div className="border-t border-border pt-6">
          <p className="font-medium">Your CV</p>
          <p className="mt-0.5 text-sm text-muted">
            PDF, up to 5 MB. Attached to your profile and shared with a company only once you match.
          </p>

          {cv ? (
            <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface-2 p-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-surface text-[var(--tone-trust)]">
                <Icon name="data" size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <a
                  href={`/api/documents/${cv.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="block truncate font-medium text-[var(--brand-deep)] hover:underline"
                >
                  {cv.fileName}
                </a>
                <span className="text-xs text-faint">
                  {kb(cv.size)} · added {new Date(cv.createdAt).toLocaleDateString()}
                </span>
              </span>
              <form action={deleteDocument}>
                <input type="hidden" name="id" value={cv.id} />
                <button
                  type="submit"
                  className="rounded-full px-3 py-1.5 text-sm text-muted transition-colors hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                >
                  Remove
                </button>
              </form>
            </div>
          ) : null}

          <form action={action} className="mt-3 flex flex-wrap items-center gap-2">
            <input type="hidden" name="kind" value="CV" />
            <input
              type="file"
              name="file"
              accept="application/pdf"
              required
              className="max-w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-surface-2 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-text"
            />
            <Button type="submit" size="sm" tone="neutral" disabled={pending}>
              {cv ? "Replace CV" : "Attach CV"}
            </Button>
          </form>
        </div>

        {/* certificates */}
        <div className="border-t border-border pt-6">
          <p className="font-medium">Certificates and course records</p>
          <p className="mt-0.5 text-sm text-muted">
            PDFs or images of anything you have earned. Shared on a match, like your CV.
          </p>

          {certificates.length ? (
            <ul className="mt-3 space-y-2">
              {certificates.map((doc) => (
                <li
                  key={doc.id}
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface-2 p-3"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface text-[var(--tone-craft)]">
                    <Icon name="verified" size={17} />
                  </span>
                  <a
                    href={`/api/documents/${doc.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--brand-deep)] hover:underline"
                  >
                    {doc.fileName}
                  </a>
                  <span className="text-xs text-faint">{kb(doc.size)}</span>
                  <form action={deleteDocument}>
                    <input type="hidden" name="id" value={doc.id} />
                    <button
                      type="submit"
                      className="rounded-full px-3 py-1.5 text-sm text-muted transition-colors hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                    >
                      Remove
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          ) : null}

          <form action={action} className={clsx("flex flex-wrap items-center gap-2", certificates.length ? "mt-3" : "mt-3")}>
            <input type="hidden" name="kind" value="CERTIFICATE" />
            <input
              type="file"
              name="file"
              accept="application/pdf,image/jpeg,image/png,image/webp"
              required
              className="max-w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-surface-2 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-text"
            />
            <Button type="submit" size="sm" tone="neutral" disabled={pending}>
              Attach certificate
            </Button>
          </form>
        </div>
      </div>
    </Card>
  );
}
