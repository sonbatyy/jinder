import { db } from "@/lib/db";

/**
 * A company's logo.
 *
 * Public on purpose: it appears on every role card a candidate swipes on, and
 * a logo is the least private thing a company owns. Cached hard because it
 * changes about once a year.
 */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const company = await db.company.findUnique({
    where: { id },
    select: { logoData: true, logoMimeType: true },
  });

  if (!company?.logoData || !company.logoMimeType) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(company.logoData), {
    headers: {
      "content-type": company.logoMimeType,
      "cache-control": "public, max-age=3600",
    },
  });
}
