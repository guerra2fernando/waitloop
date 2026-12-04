import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CircleAlert,
  Layers,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { AreaChart, FunnelBars, Sparkline } from "@/components/charts";
import { Pill } from "@/components/ui-bits";
import {
  formatDateShort,
  formatMoney,
  formatNumber,
  formatPercent,
  statusTone,
  timeAgo,
  titleCase,
} from "@/lib/format";
import type { ActivityItem, Analytics, NextWave, Project } from "@/lib/types";
import { cn } from "@/lib/utils";

const ACTIVITY_LABEL: Record<string, string> = {
  joined: "joined the waitlist",
  confirmed: "confirmed their email",
  referral_joined: "joined through a referral",
  referral_click: "clicked a referral link",
  invited: "was invited to a wave",
  claimed: "claimed a seat",
  milestone_unlocked: "unlocked a milestone",
  unsubscribed: "unsubscribed",
  status_confirmed: "was marked confirmed",
  status_invited: "was marked invited",
  status_activated: "was activated",
  status_converted: "converted",
  status_unsubscribed: "was unsubscribed",
};

function activityLabel(item: ActivityItem) {
  if (item.type === "referral_joined") {
    return "joined through a referral";
  }
  return ACTIVITY_LABEL[item.type] ?? titleCase(item.type);
}

export function ProjectOverview({
  project,
  analytics,
  activity,
}: {
  project: Project;
  analytics: Analytics;
  activity: ActivityItem[];
}) {
  const series = analytics.series;
  const last7 = series.slice(-7).reduce((s, d) => s + d.joins, 0);
  const prev7 = series.slice(-14, -7).reduce((s, d) => s + d.joins, 0);
  const delta = prev7 > 0 ? ((last7 - prev7) / prev7) * 100 : last7 > 0 ? 100 : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow text-mute">overview</div>
          <h2 className="display mt-2 text-[30px]">The loop at a glance.</h2>
        </div>
        <div className="flex items-center gap-2">
          <Pill tone="lime">
            <TrendingUp className="h-3 w-3" /> {delta >= 0 ? "+" : ""}
            {delta.toFixed(0)}% week over week
          </Pill>
          <Link
            href={`/dashboard/${project.slug}/analytics`}
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-card px-2.5 py-1.5 text-[11px] text-mute hover:text-ink"
          >
            Full analytics <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="in line"
          value={formatNumber(analytics.confirmed)}
          hint={`${formatNumber(analytics.pending)} awaiting confirmation`}
          trend={series.slice(-14).map((d) => d.joins)}
          accent={project.accent}
        />
        <KpiCard
          label="confirmed referrals"
          value={formatNumber(analytics.referrals)}
          hint={`${analytics.avg_referrals.toFixed(2)} invites per subscriber`}
          trend={series.slice(-14).map((d) => d.referrals)}
          accent="#0D0D0F"
        />
        <KpiCard
          label="k-factor"
          value={analytics.k_factor.toFixed(2)}
          hint={
            analytics.k_factor >= 1
              ? "compounding — each member brings >1"
              : "below replacement — nudges can help"
          }
          trend={series.slice(-14).map((d) => d.referrals + d.joins)}
          accent="#FF5B35"
        />
        <KpiCard
          label="attributed revenue"
          value={formatMoney(analytics.revenue_cents)}
          hint={`${analytics.converted} converted of ${analytics.activated + analytics.converted} activated`}
          trend={series.slice(-14).map((d) => d.conversions)}
          accent="#A8E22F"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <div className="rounded-2xl border border-line bg-card p-5">
          <div className="flex items-start justify-between">
            <div>
              <div className="eyebrow text-mute">the loop · last 30 days</div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="display text-[28px]">{formatNumber(analytics.growth_30d)}</span>
                <span className="text-[11.5px] text-mute">confirmed joins</span>
              </div>
            </div>
            <div className="text-right">
              <div className="mono text-[12px]">{formatNumber(analytics.referrals)}</div>
              <div className="eyebrow text-[8px] text-mute">referrals</div>
            </div>
          </div>
          <div className="mt-4">
            <AreaChart
              data={series}
              series={[
                { key: "joins", color: "#0D0D0F", label: "Joins" },
                { key: "referrals", color: "#A8E22F", label: "Referrals" },
              ]}
              height={210}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-card p-5">
          <div className="flex items-center justify-between">
            <div className="eyebrow text-mute">queue health</div>
            <Pill tone="muted">funnel</Pill>
          </div>
          <div className="mt-4">
            <FunnelBars stages={analytics.funnel} color="#0D0D0F" />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-line bg-line">
            {[
              ["activation", formatPercent(analytics.activation_rate)],
              ["conversion", formatPercent(analytics.conversion_rate)],
              ["cycle", analytics.viral_cycle_hours ? `${analytics.viral_cycle_hours}h` : "—"],
            ].map(([label, value]) => (
              <div key={label} className="bg-paper-2 px-2 py-2.5 text-center">
                <div className="mono text-[13px]">{value}</div>
                <div className="eyebrow mt-0.5 text-[7px] text-mute">{label}</div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[10.5px] leading-relaxed text-mute">
            Activation = invited → claimed. Conversion = activated → paid. Cycle = time from a
            subscriber joining to their first referral.
          </p>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr_1.1fr]">
        <div className="rounded-2xl border border-line bg-card p-5">
          <div className="flex items-center justify-between">
            <div className="eyebrow text-mute">needs attention</div>
            <span className="mono text-[9px] text-mute">{analytics.stalls.length}</span>
          </div>
          <div className="mt-3 space-y-2">
            {analytics.stalls.length === 0 ? (
              <div className="rounded-xl border border-lime-deep/25 bg-lime/15 p-3">
                <div className="flex items-center gap-2 text-[12px] font-medium">
                  <Sparkles className="h-3.5 w-3.5" /> Nothing is stalling.
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-mute">
                  The queue is moving and invites are claiming. Consider opening the next wave.
                </p>
              </div>
            ) : (
              analytics.stalls.slice(0, 3).map((stall) => (
                <div
                  key={`${stall.kind}-${stall.id}`}
                  className={cn(
                    "rounded-xl border p-3",
                    stall.severity === "high"
                      ? "border-ember/30 bg-ember/[0.06]"
                      : "border-line bg-paper-2",
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    <CircleAlert
                      className={cn(
                        "h-3 w-3",
                        stall.severity === "high" ? "text-ember" : "text-mute",
                      )}
                    />
                    <span className="text-[11.5px] font-medium">{stall.title}</span>
                  </div>
                  <p className="mt-1 text-[10.5px] text-mute">{stall.detail}</p>
                  <Link
                    href={
                      stall.kind === "cohort"
                        ? `/dashboard/${project.slug}/cohorts`
                        : `/dashboard/${project.slug}/emails`
                    }
                    className="mt-2 inline-flex items-center gap-1 text-[10.5px] font-medium text-ember hover:underline"
                  >
                    {stall.kind === "cohort" ? "Open wave" : "Send a nudge"}{" "}
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              ))
            )}
          </div>
        </div>

        <NextWaveCard project={project} wave={analytics.cohorts.find((c) => c.status === "open") ?? null} />

        <div className="rounded-2xl border border-line bg-card p-5">
          <div className="flex items-center justify-between">
            <div className="eyebrow text-mute">top referrers</div>
            <Link
              href={`/dashboard/${project.slug}/waitlist`}
              className="text-[10px] text-mute hover:text-ink"
            >
              All subscribers
            </Link>
          </div>
          <div className="mt-3 space-y-1">
            {analytics.top_referrers.slice(0, 5).map((row, i) => (
              <div key={row.id} className="flex items-center gap-2.5 rounded-lg px-1 py-1.5">
                <span className="mono w-4 text-[9px] text-mute">{i + 1}</span>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink text-[8px] font-semibold text-paper">
                  {row.name.slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[11.5px] font-medium">{row.name}</div>
                  <div className="truncate text-[9px] text-mute">{row.email}</div>
                </div>
                <div className="text-right">
                  <div className="mono text-[11px]">{row.referrals}</div>
                  <div className="eyebrow text-[6.5px] text-mute">invites</div>
                </div>
              </div>
            ))}
            {analytics.top_referrers.length === 0 && (
              <p className="text-[11px] text-mute">No referrals yet. The first share starts the loop.</p>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-card">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <div className="eyebrow text-mute">live activity</div>
          <span className="flex items-center gap-1.5 text-[9px] text-mute">
            <span className="h-1.5 w-1.5 rounded-full bg-lime-deep animate-pulse-soft" /> streaming
          </span>
        </div>
        <div className="divide-y divide-line/70">
          {activity.slice(0, 10).map((item) => (
            <div key={item.id} className="flex items-center gap-3 px-5 py-2.5">
              <span
                className={cn(
                  "h-1.5 w-1.5 shrink-0 rounded-full",
                  item.type.includes("referral")
                    ? "bg-ember"
                    : item.type.includes("milestone")
                      ? "bg-lime-deep"
                      : item.type.includes("claim")
                        ? "bg-ink"
                        : "bg-mute/40",
                )}
              />
              <div className="min-w-0 flex-1 text-[11.5px]">
                <span className="font-medium">{item.name || item.email || "Someone"}</span>{" "}
                <span className="text-mute">{activityLabel(item)}</span>
              </div>
              <span className="mono shrink-0 text-[9px] text-mute">{timeAgo(item.created_at)}</span>
            </div>
          ))}
          {activity.length === 0 && (
            <div className="px-5 py-8 text-center text-[11.5px] text-mute">
              Activity appears here as people join, confirm and refer.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  hint,
  trend,
  accent,
}: {
  label: string;
  value: string;
  hint: string;
  trend: number[];
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <div className="flex items-center justify-between">
        <div className="eyebrow text-mute">{label}</div>
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: accent }} />
      </div>
      <div className="mt-2.5 display text-[30px]">{value}</div>
      <div className="mt-1.5">
        <Sparkline values={trend.length ? trend : [0, 0]} className="h-6" color={accent} />
      </div>
      <div className="mt-1.5 text-[10.5px] leading-snug text-mute">{hint}</div>
    </div>
  );
}

function NextWaveCard({ project, wave }: { project: Project; wave: Analytics["cohorts"][0] | null }) {
  const pct = wave && wave.seats ? Math.min(100, (wave.filled / wave.seats) * 100) : 0;
  return (
    <div className="relative overflow-hidden rounded-2xl border border-ink bg-ink p-5 text-paper">
      <div className="pointer-events-none absolute inset-0 grid-bg-dark opacity-40" />
      <div className="relative flex items-center justify-between">
        <div className="eyebrow text-paper/40">invite wave</div>
        <Layers className="h-3.5 w-3.5 text-paper/30" />
      </div>
      {wave ? (
        <>
          <div className="relative mt-3 text-[15px] font-semibold">{wave.name}</div>
          <div className="relative mt-1 text-[10.5px] text-paper/40">
            wave {String(wave.wave).padStart(2, "0")} · {wave.status}
          </div>
          <div className="relative mt-4 flex items-end justify-between">
            <div>
              <div className="mono text-[26px] text-lime">{wave.claimed}</div>
              <div className="eyebrow text-[7px] text-paper/35">claimed</div>
            </div>
            <div className="text-right">
              <div className="mono text-[13px]">{wave.filled} / {wave.seats}</div>
              <div className="eyebrow text-[7px] text-paper/35">seats filled</div>
            </div>
          </div>
          <div className="relative mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-lime" style={{ width: `${Math.max(2, pct)}%` }} />
          </div>
          <div className="relative mt-4 flex items-center justify-between">
            <span className="text-[10px] text-paper/40">
              claim rate {formatPercent(wave.claim_rate)}
            </span>
            <Link
              href={`/dashboard/${project.slug}/cohorts`}
              className="inline-flex items-center gap-1 text-[10.5px] font-medium text-lime"
            >
              Manage <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </>
      ) : (
        <>
          <div className="relative mt-3 text-[15px] font-semibold">No wave open</div>
          <p className="relative mt-1 text-[11px] leading-relaxed text-paper/40">
            Pick the top of the queue and open a deliberately small first cohort.
          </p>
          <Link
            href={`/dashboard/${project.slug}/cohorts`}
            className="relative mt-4 inline-flex items-center gap-1 rounded-lg bg-lime px-3 py-2 text-[11px] font-semibold text-ink"
          >
            Open a wave <ArrowRight className="h-3 w-3" />
          </Link>
        </>
      )}
    </div>
  );
}
