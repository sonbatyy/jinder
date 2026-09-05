import { redirect } from "next/navigation";

/**
 * The queue lives inside browse now, selected with the role picker there.
 * This route is kept so existing links and bookmarks still land correctly.
 */
export default async function RoleQueueRedirect({
  params,
}: {
  params: Promise<{ roleId: string }>;
}) {
  const { roleId } = await params;
  redirect(`/company/browse?role=${roleId}`);
}
