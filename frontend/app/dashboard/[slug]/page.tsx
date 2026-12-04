import { notFound } from "next/navigation";
import { ProjectOverview } from "@/components/dashboard/overview";
import { ApiError } from "@/lib/api";
import { serverApi } from "@/lib/server-api";
import type { ActivityItem, Analytics, Project } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function OverviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  try {
    const [project, analytics, activity] = await Promise.all([
      serverApi<Project>(`/api/projects/${slug}`),
      serverApi<Analytics>(`/api/projects/${slug}/analytics`),
      serverApi<{ items: ActivityItem[] }>(`/api/projects/${slug}/activity?limit=14`),
    ]);
    return (
      <ProjectOverview project={project} analytics={analytics} activity={activity.items} />
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}
