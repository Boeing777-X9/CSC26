import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, isAdminEmail, listAccessibleMembers } from "@/lib/crud";
import type { MemberPreviewOption } from "@/types/member";
import MemberProfileView from "@/components/member/MemberProfileView";

export const dynamic = "force-dynamic";

interface MemberPageProps
{
  searchParams:
  {
    view?: string;
  };
}

export default async function MemberPage({ searchParams }: MemberPageProps)
{
  const supabase = createClient();
  const user = await getCurrentUser(supabase);

  if (!user)
  {
    redirect("/login?next=/member");
  }

  const userEmail = user.email ?? "";
  const normalizedEmail = userEmail.trim().toLowerCase();
  const googleName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    userEmail.split("@")[0] ||
    "Member";
  const googleAvatar =
    (user.user_metadata?.avatar_url as string | undefined) ||
    (user.user_metadata?.picture as string | undefined);

  const isAdmin = await isAdminEmail(supabase, userEmail);
  const members = await listAccessibleMembers(supabase);
  const requestedView = searchParams?.view?.trim().toLowerCase();

  const requestedPreview =
    isAdmin && requestedView
      ? members.find((entry) => entry.name.trim().toLowerCase() === requestedView) ?? null
      : null;

  const ownMember =
    members.find(
      (entry) =>
        entry.userId === user.id ||
        entry.gmail?.trim().toLowerCase() === normalizedEmail ||
        entry.outlookId?.trim().toLowerCase() === normalizedEmail
    ) ?? null;

  const member = requestedPreview ?? ownMember;
  if (!member && !isAdmin)
  {
    redirect("/login?error=unauthorized-member");
  }

  const previewOptions: MemberPreviewOption[] = isAdmin
    ? members.map((entry) => (
      {
        name: entry.name,
        post: entry.post,
        status: entry.status,
        resignedAt: entry.resignedAt
      }))
    : [];

  return (
    <MemberProfileView
      key={member?.name ?? userEmail}
      userEmail={userEmail}
      googleName={googleName}
      googleAvatar={googleAvatar}
      member={member}
      isAdmin={isAdmin}
      isPreview={Boolean(requestedPreview)}
      previewOptions={previewOptions}
    />
  );
}
