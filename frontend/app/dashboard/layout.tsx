import type { Metadata } from "next";
import { requireUser, serverApi } from "@/lib/server-api";
import { DashboardShell } from "@/components/dashboard/shell";
import type { ProjectSummary } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  let projects: ProjectSummary[] = [];
  try {
    projects = await serverApi<ProjectSummary[]>("/api/projects");
  } catch {
    projects = [];
  }
  return (
    <DashboardShell user={user} projects={projects}>
      {children}
    </DashboardShell>
  );
}
