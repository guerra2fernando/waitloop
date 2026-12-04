import type { Metadata } from "next";
import { PublicShell } from "@/components/public-shell";
import { UnsubscribePanel } from "@/components/waitlist/unsubscribe-panel";

export const metadata: Metadata = {
  title: "Unsubscribe",
  robots: { index: false, follow: false },
};

export default async function UnsubscribePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return (
    <PublicShell>
      <UnsubscribePanel code={code} />
    </PublicShell>
  );
}
