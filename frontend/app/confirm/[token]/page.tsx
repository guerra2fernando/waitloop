import type { Metadata } from "next";
import { PublicShell } from "@/components/public-shell";
import { ConfirmPanel } from "@/components/waitlist/confirm-panel";

export const metadata: Metadata = {
  title: "Confirm your spot",
  robots: { index: false, follow: false },
};

export default async function ConfirmPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return (
    <PublicShell>
      <ConfirmPanel token={token} />
    </PublicShell>
  );
}
