import { ProjectsView } from "@/components/dashboard/projects-view";
import { requireUser, serverApi } from "@/lib/server-api";
import type { ProjectSummary } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string; welcome?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  let projects: ProjectSummary[] = [];
  try {
    projects = await serverApi<ProjectSummary[]>("/api/projects");
  } catch {
    projects = [];
  }
  return (
    <ProjectsView
      projects={projects}
      initialOpen={params.new === "1" || params.welcome === "1"}
      userName={user.name}
    />
  );
}
