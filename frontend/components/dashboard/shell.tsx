"use client";

import {
  ArrowUpRight,
  BarChart3,
  ExternalLink,
  Layers,
  LayoutGrid,
  LogOut,
  Mail,
  Menu,
  Plus,
  Settings,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/brand";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { clientApi } from "@/lib/api";
import { formatNumber, initials } from "@/lib/format";
import type { ProjectSummary, User } from "@/lib/types";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "", label: "Overview", icon: LayoutGrid },
  { key: "waitlist", label: "Waitlist", icon: Users },
  { key: "cohorts", label: "Cohorts", icon: Layers },
  { key: "milestones", label: "Milestones", icon: Sparkles },
  { key: "emails", label: "Emails", icon: Mail },
  { key: "analytics", label: "Analytics", icon: BarChart3 },
  { key: "settings", label: "Settings", icon: Settings },
];

function SidebarContent({
  user,
  projects,
  pathname,
  onNavigate,
}: {
  user: User;
  projects: ProjectSummary[];
  pathname: string;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const activeSlug = pathname.startsWith("/dashboard/") ? pathname.split("/")[2] : null;

  async function logout() {
    await clientApi("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 py-5">
        <Logo href="/dashboard" inverted />
        <Link
          href="/"
          target="_blank"
          className="text-paper/30 transition-colors hover:text-paper"
          aria-label="Open marketing site"
        >
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="px-5">
        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
          <div className="eyebrow text-[8px] text-paper/30">workspace</div>
          <div className="mt-1 truncate text-[12px] font-medium text-paper">
            {user.name || user.email.split("@")[0]}
          </div>
          <div className="truncate text-[10.5px] text-paper/35">{user.email}</div>
        </div>
      </div>

      <nav className="mt-5 flex-1 overflow-y-auto px-3 pb-4">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className={cn(
            "dash-link flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px]",
            pathname === "/dashboard"
              ? "bg-white/10 text-paper"
              : "text-paper/55 hover:bg-white/[0.05] hover:text-paper",
          )}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          All projects
          <span className="mono ml-auto text-[9px] text-paper/30">{projects.length}</span>
        </Link>

        <div className="eyebrow mt-6 px-2.5 text-[8px] text-paper/25">your loops</div>
        <div className="mt-2 space-y-0.5">
          {projects.map((project) => {
            const active = activeSlug === project.slug;
            return (
              <Link
                key={project.id}
                href={`/dashboard/${project.slug}`}
                onClick={onNavigate}
                className={cn(
                  "dash-link group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px]",
                  active
                    ? "bg-lime text-ink"
                    : "text-paper/55 hover:bg-white/[0.05] hover:text-paper",
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 shrink-0 rounded-full",
                    active ? "bg-ink" : "bg-paper/30",
                  )}
                  style={!active ? { background: project.accent } : undefined}
                />
                <span className="truncate">{project.name}</span>
                <span
                  className={cn(
                    "mono ml-auto text-[9px]",
                    active ? "text-ink/50" : "text-paper/25",
                  )}
                >
                  {formatNumber(project.waitlist_count)}
                </span>
              </Link>
            );
          })}
        </div>

        <Link
          href="/dashboard?new=1"
          onClick={onNavigate}
          className="mt-3 flex items-center gap-2 rounded-lg border border-dashed border-white/15 px-2.5 py-2 text-[11.5px] text-paper/40 transition-colors hover:border-lime/40 hover:text-lime"
        >
          <Plus className="h-3.5 w-3.5" /> New loop
        </Link>
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-lime text-[9px] font-bold text-ink">
            {initials(user.name, user.email)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[11px] font-medium text-paper">
              {user.name || "Operator"}
            </div>
            <div className="truncate text-[9.5px] text-paper/30">{user.email}</div>
          </div>
          <button
            onClick={logout}
            className="rounded-md p-1.5 text-paper/35 transition-colors hover:bg-white/10 hover:text-paper"
            aria-label="Log out"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function DashboardShell({
  user,
  projects,
  children,
}: {
  user: User;
  projects: ProjectSummary[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const activeSlug = pathname.startsWith("/dashboard/") ? pathname.split("/")[2] : null;
  const activeProject = projects.find((p) => p.slug === activeSlug);
  const activeTab = pathname.startsWith("/dashboard/")
    ? (pathname.split("/")[3] ?? "")
    : "";
  const tabLabel = TABS.find((t) => t.key === activeTab)?.label;

  return (
    <div className="flex min-h-screen bg-paper">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] border-r border-white/5 bg-ink lg:block">
        <SidebarContent user={user} projects={projects} pathname={pathname} />
      </aside>

      <div className="flex min-h-screen flex-1 flex-col lg:pl-[248px]">
        <header className="sticky top-0 z-30 border-b border-line bg-paper/85 backdrop-blur">
          <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <Sheet open={open} onOpenChange={setOpen}>
                <SheetTrigger className="rounded-lg border border-line p-2 lg:hidden">
                  <Menu className="h-4 w-4" />
                </SheetTrigger>
                <SheetContent side="left" className="w-[268px] border-0 bg-ink p-0">
                  <SheetHeader className="sr-only">
                    <SheetTitle>Navigation</SheetTitle>
                  </SheetHeader>
                  <SidebarContent
                    user={user}
                    projects={projects}
                    pathname={pathname}
                    onNavigate={() => setOpen(false)}
                  />
                </SheetContent>
              </Sheet>

              <div className="flex min-w-0 items-center gap-2 text-[12px]">
                <Link href="/dashboard" className="hidden text-mute hover:text-ink sm:block">
                  Projects
                </Link>
                {activeProject && (
                  <>
                    <span className="hidden text-mute/50 sm:block">/</span>
                    <Link
                      href={`/dashboard/${activeProject.slug}`}
                      className="truncate font-medium text-ink"
                    >
                      {activeProject.name}
                    </Link>
                    {tabLabel && tabLabel !== "Overview" && (
                      <>
                        <span className="text-mute/50">/</span>
                        <span className="text-mute">{tabLabel}</span>
                      </>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {activeProject && (
                <Link
                  href={`/w/${activeProject.slug}`}
                  target="_blank"
                  className="hidden items-center gap-1.5 rounded-lg border border-line bg-card px-2.5 py-1.5 text-[11px] text-mute transition-colors hover:text-ink sm:inline-flex"
                >
                  <ExternalLink className="h-3 w-3" /> Public page
                </Link>
              )}
              <Link
                href="/dashboard?new=1"
                className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-3 py-1.5 text-[11.5px] font-medium text-paper transition-colors hover:bg-ink-2"
              >
                <Plus className="h-3.5 w-3.5" /> New loop
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
