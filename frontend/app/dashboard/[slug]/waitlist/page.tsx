import { notFound } from "next/navigation";
import { WaitlistView } from "@/components/dashboard/waitlist-view";
import { ApiError } from "@/lib/api";
import { serverApi } from "@/lib/server-api";
import type { Analytics } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function WaitlistPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  try {
    const analytics = await serverApi<Analytics>(`/api/projects/${slug}/analytics`);
    return (
      <WaitlistView
        slug={slug}
        totalAll={analytics.waitlist}
        counts={{
          pending: analytics.pending,
          confirmed: analytics.confirmed - analytics.invited - analytics.activated - analytics.converted,
          invited: analytics.invited,
          activated: analytics.activated,
          converted: analytics.converted,
          unsubscribed: analytics.unsubscribed,
        }}
      />
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}
