import { getSession } from "@/lib/auth";
import { exportMyData } from "@/lib/privacy-actions";

export const dynamic = "force-dynamic";

/** Downloads the caller's full data export as JSON. */
export async function GET() {
  const session = await getSession();
  if (!session) return new Response("Unauthorized", { status: 401 });

  const data = await exportMyData();
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="jinder-export-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
