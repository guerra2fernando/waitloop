"use client";

import { ArrowRight, ArrowUpRight, Loader2, Plus, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Sparkline } from "@/components/charts";
import { EmptyState, Pill } from "@/components/ui-bits";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { clientApi } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import type { Project, ProjectSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

const ACCENTS = ["#C6FF4F", "#FF5B35", "#7DD3FC", "#C4B5FD", "#FDE68A", "#0D0D0F"];

export function ProjectsView({
  projects,
  initialOpen,
  userName,
}: {
  projects: ProjectSummary[];
  initialOpen: boolean;
  userName: string;
}) {
  const [open, setOpen] = useState(initialOpen);
  const totalWaitlist = projects.reduce((sum, p) => sum + p.waitlist_count, 0);
  const totalReferrals = projects.reduce((sum, p) => sum + p.referral_count, 0);
  const totalRevenue = projects.reduce((sum, p) => sum + p.revenue_cents, 0);

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow flex items-center gap-2 text-mute">
            <span className="h-1.5 w-1.5 rounded-full bg-lime-deep animate-pulse-soft" />
            workspace
          </div>
          <h1 className="display mt-3 text-[clamp(2rem,3.4vw,2.9rem)]">
            Your loops{userName ? `, ${userName.split(" ")[0]}` : ""}.
          </h1>
          <p className="mt-2 max-w-md text-[13px] text-mute">
            Every project is a self-growing queue. Open a wave, send a nudge, watch the line move.
          </p>
        </div>
        <button
          onClick={() => setOpen(true)}
          className="btn-lime inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[12.5px] font-semibold"
        >
          <Plus className="h-4 w-4" /> New loop
        </button>
      </div>

      {projects.length > 0 && (
        <div className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4">
          {[
            ["total in line", formatNumber(totalWaitlist)],
            ["confirmed referrals", formatNumber(totalReferrals)],
            ["revenue attributed", `$${formatNumber(Math.round(totalRevenue / 100))}`],
            ["active loops", String(projects.length)],
          ].map(([label, value]) => (
            <div key={label} className="bg-card px-4 py-4">
              <div className="display text-[24px]">{value}</div>
              <div className="eyebrow mt-1 text-[8px] text-mute">{label}</div>
            </div>
          ))}
        </div>
      )}

      {projects.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title="No loops yet"
            description="Create your first waitlist. You'll get a public page, referral jumps, invite waves and a live dashboard in under a minute."
            action={
              <button
                onClick={() => setOpen(true)}
                className="btn-lime inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[12.5px] font-semibold"
              >
                <Sparkles className="h-4 w-4" /> Create your first loop
              </button>
            }
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
          <button
            onClick={() => setOpen(true)}
            className="card-lift flex min-h-[230px] flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-card/40 text-mute transition-colors hover:border-ink/30 hover:text-ink"
          >
            <Plus className="h-5 w-5" />
            <span className="mt-2 text-[12.5px] font-medium">Start another loop</span>
            <span className="mt-1 text-[11px] text-mute">A new product, a new queue.</span>
          </button>
        </div>
      )}

      <CreateProjectDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}

function ProjectCard({ project }: { project: ProjectSummary }) {
  const wave = project.next_wave;
  const pct = wave && wave.seats ? Math.min(100, (wave.filled / wave.seats) * 100) : 0;
  return (
    <Link
      href={`/dashboard/${project.slug}`}
      className="card-lift group overflow-hidden rounded-2xl border border-line bg-card"
    >
      <div className="p-5">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: project.accent }}
            />
            <div>
              <div className="text-[15px] font-semibold tracking-[-0.02em]">{project.name}</div>
              <div className="mono text-[9px] text-mute">/w/{project.slug}</div>
            </div>
          </div>
          <ArrowUpRight className="h-4 w-4 text-mute transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" />
        </div>

        <p className="mt-3 line-clamp-1 text-[12px] text-mute">
          {project.tagline || "A waitlist that grows itself."}
        </p>

        <div className="mt-4 rounded-xl border border-line/70 bg-paper-2 px-2 pb-1 pt-2">
          <Sparkline values={project.trend} className="h-12" color={project.accent === "#0D0D0F" ? "#0D0D0F" : project.accent} fill />
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3">
          <div>
            <div className="mono text-[16px]">{formatNumber(project.waitlist_count)}</div>
            <div className="eyebrow text-[7.5px] text-mute">in line</div>
          </div>
          <div>
            <div className="mono text-[16px]">{formatNumber(project.referral_count)}</div>
            <div className="eyebrow text-[7.5px] text-mute">referrals</div>
          </div>
          <div>
            <div className="mono text-[16px]">{project.k_factor.toFixed(2)}</div>
            <div className="eyebrow text-[7.5px] text-mute">k-factor</div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line bg-paper px-5 py-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[10.5px] text-mute">
              {wave ? `${wave.name} · ${wave.filled}/${wave.seats}` : "No wave open yet"}
            </span>
            <span className="mono text-[9px] text-mute">
              {wave?.status === "open" ? "open" : wave?.status ?? "—"}
            </span>
          </div>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-ink/10">
            <div
              className="h-full rounded-full bg-ink"
              style={{ width: `${Math.max(2, pct)}%` }}
            />
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-medium">
          Open <ArrowRight className="h-3 w-3" />
        </span>
      </div>
    </Link>
  );
}

function CreateProjectDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [headline, setHeadline] = useState("");
  const [accent, setAccent] = useState(ACCENTS[0]);
  const [launch, setLaunch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const project = await clientApi<Project>("/api/projects", {
        method: "POST",
        body: JSON.stringify({
          name,
          tagline,
          headline: headline || `${name} opens soon.`,
          accent,
          launch_at: launch ? new Date(launch).toISOString() : null,
        }),
      });
      toast.success("Loop created.");
      onOpenChange(false);
      router.push(`/dashboard/${project.slug}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the project.");
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="text-[20px] tracking-[-0.03em]">Start a new loop</DialogTitle>
          <DialogDescription className="text-[12.5px]">
            You can change everything later. The public page goes live immediately.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3">
          <label className="block">
            <span className="eyebrow mb-1.5 block text-[8px] text-mute">project name</span>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Orbit Notes"
              className="h-10 w-full rounded-xl border border-line bg-card px-3 text-[13px] outline-none focus:border-ink"
            />
          </label>
          <label className="block">
            <span className="eyebrow mb-1.5 block text-[8px] text-mute">one-line tagline</span>
            <input
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="A calmer place for your team's decisions."
              className="h-10 w-full rounded-xl border border-line bg-card px-3 text-[13px] outline-none focus:border-ink"
            />
          </label>
          <label className="block">
            <span className="eyebrow mb-1.5 block text-[8px] text-mute">public headline</span>
            <input
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Decisions deserve a paper trail."
              className="h-10 w-full rounded-xl border border-line bg-card px-3 text-[13px] outline-none focus:border-ink"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <span className="eyebrow mb-1.5 block text-[8px] text-mute">accent</span>
              <div className="flex items-center gap-1.5">
                {ACCENTS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setAccent(color)}
                    className={cn(
                      "h-7 w-7 rounded-full border-2 transition-transform",
                      accent === color ? "scale-110 border-ink" : "border-transparent",
                    )}
                    style={{ background: color }}
                    aria-label={color}
                  />
                ))}
              </div>
            </div>
            <label className="block">
              <span className="eyebrow mb-1.5 block text-[8px] text-mute">launch date</span>
              <input
                type="datetime-local"
                value={launch}
                onChange={(e) => setLaunch(e.target.value)}
                className="h-10 w-full rounded-xl border border-line bg-card px-3 text-[12px] outline-none focus:border-ink"
              />
            </label>
          </div>

          {error && <p className="text-[12px] text-ember">{error}</p>}

          <DialogFooter className="pt-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-xl border border-line px-4 py-2.5 text-[12px] text-mute hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn-lime inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[12px] font-semibold"
            >
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Create loop"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
