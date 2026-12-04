import { CohortsView } from "@/components/dashboard/cohorts-view";

export const dynamic = "force-dynamic";

export default async function CohortsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <CohortsView slug={slug} />;
}
