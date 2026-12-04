import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicShell } from "@/components/public-shell";
import { WaitlistExperience } from "@/components/waitlist/experience";
import { ApiError, publicApi } from "@/lib/api";
import type { PublicProject } from "@/lib/types";

export const dynamic = "force-dynamic";

async function getProject(slug: string): Promise<PublicProject> {
  try {
    return await publicApi<PublicProject>(`/api/public/projects/${slug}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const project = await publicApi<PublicProject>(`/api/public/projects/${slug}`);
    return {
      title: `${project.name} — join the waitlist`,
      description: project.subheadline || project.tagline,
      openGraph: {
        title: `${project.name} — join the waitlist`,
        description: project.subheadline || project.tagline,
        type: "website",
      },
    };
  } catch {
    return { title: "Waitlist" };
  }
}

export default async function WaitlistPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await getProject(slug);
  return (
    <PublicShell>
      <WaitlistExperience project={project} />
    </PublicShell>
  );
}
