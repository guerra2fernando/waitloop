"use client";

import { ArrowUpRight, BarChart3, Layers, LayoutGrid, Mail, Settings, Sparkles, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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

export function ProjectTabs({ slug }: { slug: string }) {
  const pathname = usePathname();
  const base = `/dashboard/${slug}`;
  return (
    <div className="scrollbar-none -mb-px flex gap-1 overflow-x-auto">
      {TABS.map((tab) => {
        const href = tab.key ? `${base}/${tab.key}` : base;
        const active = pathname === href;
        const Icon = tab.icon;
        return (
          <Link
            key={tab.key}
            href={href}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-3 text-[12px] transition-colors",
              active
                ? "border-ink font-medium text-ink"
                : "border-transparent text-mute hover:text-ink",
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {tab.label}
          </Link>
        );
      })}
      <Link
        href={`/w/${slug}`}
        target="_blank"
        className="ml-auto hidden shrink-0 items-center gap-1.5 px-3 py-3 text-[11.5px] text-mute hover:text-ink sm:inline-flex"
      >
        View live <ArrowUpRight className="h-3 w-3" />
      </Link>
    </div>
  );
}
