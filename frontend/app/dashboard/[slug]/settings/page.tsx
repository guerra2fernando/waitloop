import { SettingsView } from "@/components/dashboard/settings-view";
import { serverApi } from "@/lib/server-api";
import type { Project } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await serverApi<Project>(`/api/projects/${slug}`);
  return <SettingsView project={project} />;
}
