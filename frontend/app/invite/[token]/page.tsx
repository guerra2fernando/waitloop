import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClaimPanel } from "@/components/waitlist/claim-panel";
import { ApiError, publicApi } from "@/lib/api";
import type { Invite } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your invite",
  robots: { index: false, follow: false },
};

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  let invite: Invite;
  try {
    invite = await publicApi<Invite>(`/api/public/invite/${token}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
  return <ClaimPanel invite={invite} />;
}
