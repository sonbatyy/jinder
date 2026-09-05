import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Serves an uploaded file.
 *
 * Access rules, deliberately tight because a CV is somebody's whole history:
 *   - the candidate always sees their own
 *   - a company member sees the photo unless the candidate is confidential
 *   - a company member sees the CV and certificates only after a mutual match
 *
 * Anything else is a 404 rather than a 403, so the endpoint does not confirm
 * that a document exists to somebody who may not see it.
 */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return new Response("Not found", { status: 404 });

  const doc = await db.candidateDocument.findUnique({
    where: { id },
    include: { profile: { select: { id: true, userId: true, confidential: true } } },
  });
  if (!doc) return new Response("Not found", { status: 404 });

  let allowed = doc.profile.userId === user.id;

  if (!allowed && user.type === "COMPANY") {
    const membership = await db.companyMember.findFirst({
      where: { userId: user.id, active: true },
      select: { companyId: true },
    });
    if (membership) {
      const matched = await db.match.findFirst({
        where: { candidateId: doc.profile.id, role: { companyId: membership.companyId } },
        select: { id: true },
      });
      allowed = doc.kind === "PHOTO" ? !doc.profile.confidential || !!matched : !!matched;
    }
  }

  if (!allowed) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(doc.data), {
    headers: {
      "content-type": doc.mimeType,
      "content-length": String(doc.size),
      "content-disposition": `inline; filename="${doc.fileName.replace(/"/g, "")}"`,
      // Never cached. These are CVs and photos behind a per viewer permission
      // check, so a stored copy could be replayed to the next person using the
      // same browser after a session change.
      "cache-control": "no-store, private",
    },
  });
}
