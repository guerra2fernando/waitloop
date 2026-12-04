import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, ExternalLink } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { Countdown } from "@/components/countdown";
import { ProjectTabs } from "@/components/dashboard/project-tabs";
import { Pill } from "@/components/ui-bits";
import { ApiError } from "@/lib/api";
import { serverApi } from "@/lib/server-api";
import { formatNumber, daysUntil } from "@/lib/format";
import type { Project } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return { title: slug.replace(/-/g, " ") };
}

export default async function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let project: Project;
  try {
    project = await serverApi<Project>(`/api/projects/${slug}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  const publicUrl = `https://waitloop.lengrowth.com/w/${project.slug}`;
  const days = daysUntil(project.launch_at);

  return (
    <div>
      <div className="border-b border-line bg-paper">
        <div className="mx-auto max-w-[1280px] px-4 pt-5 sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[24px] font-semibold tracking-[-0.035em]">{project.name}</h1>
                {project.is_published ? (
                  <Pill tone="lime">
                    <span className="h-1 w-1 rounded-full bg-lime-deep" /> live
                  </Pill>
                ) : (
                  <Pill tone="muted">draft</Pill>
                )}
                {days !== null && (
                  <Pill tone="muted">{days}d to launch</Pill>
                )}
              </div>
              <p className="mt-1 max-w-xl text-[12.5px] text-mute">
                {project.tagline || "A waitlist that grows itself."}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Link
                  href={`/w/${project.slug}`}
                  target="_blank"
                  className="mono inline-flex items-center gap-1 text-[10.5px] text-mute hover:text-ink"
                >
                  /w/{project.slug} <ExternalLink className="h-3 w-3" />
                </Link>
                <span className="text-mute/30">·</span>
                <CopyButton value={publicUrl} label="Copy public link" />
              </div>
            </div>

            <div className="flex items-center gap-2">
              {project.launch_at && (
                <div className="hidden rounded-xl border border-line bg-card px-3 py-2 sm:block">
                  <div className="eyebrow text-[7.5px] text-mute">launch countdown</div>
                  <Countdown date={project.launch_at} compact className="mt-0.5 block" />
                </div>
              )}
              <Link
                href={`/w/${project.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-3.5 py-2.5 text-[11.5px] font-medium text-paper transition-colors hover:bg-ink-2"
              >
                Open public page <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="mt-3">
            <ProjectTabs slug={project.slug} />
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6">{children}</div>
    </div>
  );
}
