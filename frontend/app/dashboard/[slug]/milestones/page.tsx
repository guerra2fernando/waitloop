import { MilestonesView } from "@/components/dashboard/milestones-view";

export const dynamic = "force-dynamic";

export default async function MilestonesPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <MilestonesView slug={slug} />;
}
