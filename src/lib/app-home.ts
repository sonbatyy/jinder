import "server-only";
import { getCurrentUser } from "./auth";

/**
 * Where a signed in person's own part of the product lives.
 *
 * The public pages are reachable from inside the product (help and contact are
 * linked from settings), so they need to know whether somebody is signed in.
 * Returns null when nobody is, which is the normal case out here.
 */
export async function appHome(): Promise<{ href: string; label: string } | null> {
  const user = await getCurrentUser();
  if (!user) return null;

  if (user.type === "CANDIDATE") return { href: "/candidate/discover", label: "Back to jinder" };
  if (user.type === "ADMIN") return { href: "/admin", label: "Back to jinder" };
  return { href: "/company/browse", label: "Back to jinder" };
}
