import { AreaChart, FunnelBars } from "@/components/charts";
import { Pill } from "@/components/ui-bits";
import { serverApi } from "@/lib/server-api";
import {
  formatMoney,
  formatNumber,
  formatPercent,
  titleCase,
} from "@/lib/format";
import type { Analytics } from "@/lib/types";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const analytics = await serverApi<Analytics>(`/api/projects/${slug}/analytics`);
  const sourceTotal = Math.max(1, analytics.sources.reduce((s, x) => s + x.count, 0));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow text-mute">analytics</div>
          <h2 className="display mt-2 text-[30px]">From waitlist to revenue.</h2>
          <p className="mt-1 max-w-lg text-[12px] text-mute">
            The whole loop, measured. Which invites compound, which cohorts stall, and where the
            queue goes quiet.
          </p>
        </div>
        <Pill tone="muted">last 30 days</Pill>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["in line", formatNumber(analytics.confirmed), `${formatNumber(analytics.pending)} pending`],
          ["k-factor", analytics.k_factor.toFixed(2), analytics.k_factor >= 1 ? "compounding" : "needs nudges"],
          ["activation", formatPercent(analytics.activation_rate), `${analytics.activated + analytics.converted} activated`],
          ["revenue", formatMoney(analytics.revenue_cents), `${analytics.converted} converted`],
        ].map(([label, value, hint], i) => (
          <div
            key={label}
            className={cn(
              "rounded-2xl border p-5",
              i === 1 ? "border-ink bg-ink text-paper" : "border-line bg-card",
            )}
          >
            <div className={cn("eyebrow", i === 1 ? "text-paper/40" : "text-mute")}>{label}</div>
            <div className="display mt-2.5 text-[34px]">{value}</div>
            <div className={cn("mt-1 text-[10.5px]", i === 1 ? "text-lime/80" : "text-mute")}>
              {hint}
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-line bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="eyebrow text-mute">growth decomposition</div>
            <div className="mt-1 text-[13px] font-medium">
              {formatNumber(analytics.growth_30d)} confirmed joins ·{" "}
              {formatNumber(analytics.referrals)} referral joins
            </div>
          </div>
          <div className="flex gap-4 text-right">
            <div>
              <div className="mono text-[14px]">{analytics.avg_referrals.toFixed(2)}</div>
              <div className="eyebrow text-[7px] text-mute">invites / member</div>
            </div>
            <div>
              <div className="mono text-[14px]">
                {analytics.viral_cycle_hours ? `${analytics.viral_cycle_hours}h` : "—"}
              </div>
              <div className="eyebrow text-[7px] text-mute">viral cycle</div>
            </div>
          </div>
        </div>
        <div className="mt-4">
          <AreaChart
            data={analytics.series}
            series={[
              { key: "joins", color: "#0D0D0F", label: "Joins" },
              { key: "referrals", color: "#A8E22F", label: "Referrals" },
              { key: "activations", color: "#FF5B35", label: "Activations" },
            ]}
            height={260}
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-line bg-card p-5">
          <div className="eyebrow text-mute">funnel</div>
          <div className="mt-4">
            <FunnelBars stages={analytics.funnel} />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-paper px-3 py-2">
              <div className="mono text-[14px]">{formatPercent(analytics.conversion_rate)}</div>
              <div className="eyebrow text-[7px] text-mute">activated → paid</div>
            </div>
            <div className="rounded-lg bg-paper px-3 py-2">
              <div className="mono text-[14px]">{formatPercent(analytics.activation_rate)}</div>
              <div className="eyebrow text-[7px] text-mute">invited → claimed</div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-card p-5">
          <div className="eyebrow text-mute">acquisition sources</div>
          <div className="mt-4 space-y-2.5">
            {analytics.sources.map((source) => (
              <div key={source.name}>
                <div className="flex items-baseline justify-between">
                  <span className="text-[11.5px] capitalize">{source.name}</span>
                  <span className="mono text-[10px] text-mute">{source.count}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/10">
                  <div
                    className="h-full rounded-full bg-ink"
                    style={{ width: `${Math.max(2, (source.count / sourceTotal) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
            {analytics.sources.length === 0 && (
              <p className="text-[11px] text-mute">No source data yet.</p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-card p-5">
          <div className="eyebrow text-mute">milestone unlocks</div>
          <div className="mt-4 space-y-3">
            {analytics.milestones.map((m) => {
              const max = Math.max(1, ...analytics.milestones.map((x) => x.unlocked));
              return (
                <div key={m.id}>
                  <div className="flex items-baseline justify-between">
                    <span className="text-[11.5px]">
                      <span className="mono text-[9px] text-mute">{m.threshold}×</span> {m.title}
                    </span>
                    <span className="mono text-[10px]">{m.unlocked}</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/10">
                    <div
                      className="h-full rounded-full bg-lime-deep"
                      style={{ width: `${Math.max(2, (m.unlocked / max) * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {analytics.milestones.length === 0 && (
              <p className="text-[11px] text-mute">No milestones configured.</p>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="overflow-hidden rounded-2xl border border-line bg-card">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <div className="eyebrow text-mute">cohort performance</div>
            <span className="mono text-[9px] text-mute">{analytics.cohorts.length} waves</span>
          </div>
          <div className="thin-scroll overflow-x-auto">
            <table className="w-full min-w-[540px] text-left">
              <thead>
                <tr className="border-b border-line bg-paper/50">
                  {["wave", "seats", "filled", "claimed", "claim rate", "status"].map((h) => (
                    <th key={h} className="eyebrow px-4 py-2 text-[8px] font-normal text-mute">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {analytics.cohorts.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-2.5">
                      <div className="text-[11.5px] font-medium">{c.name}</div>
                      <div className="mono text-[8.5px] text-mute">wave {c.wave}</div>
                    </td>
                    <td className="mono px-4 py-2.5 text-[10.5px]">{c.seats}</td>
                    <td className="mono px-4 py-2.5 text-[10.5px]">{c.filled}</td>
                    <td className="mono px-4 py-2.5 text-[10.5px]">{c.claimed}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={cn(
                          "mono text-[10.5px]",
                          c.claim_rate < 0.35 ? "text-ember" : "text-ink",
                        )}
                      >
                        {formatPercent(c.claim_rate)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="rounded-full border border-line px-2 py-0.5 text-[8.5px] text-mute">
                        {titleCase(c.status)}
                      </span>
                    </td>
                  </tr>
                ))}
                {analytics.cohorts.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[11px] text-mute">
                      No cohorts yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-card p-5">
          <div className="eyebrow text-mute">top referrers</div>
          <div className="mt-3 space-y-1">
            {analytics.top_referrers.map((r, i) => (
              <div key={r.id} className="flex items-center gap-2.5 rounded-lg px-1 py-1.5">
                <span className="mono w-4 text-[9px] text-mute">{i + 1}</span>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink text-[8px] font-semibold text-paper">
                  {r.name.slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[11px] font-medium">{r.name}</div>
                  <div className="truncate text-[8.5px] text-mute">{r.email}</div>
                </div>
                <div className="text-right">
                  <div className="mono text-[10.5px]">{r.referrals}</div>
                  <div className="eyebrow text-[6.5px] text-mute">{r.activated} activated</div>
                </div>
              </div>
            ))}
            {analytics.top_referrers.length === 0 && (
              <p className="text-[11px] text-mute">No referrers yet.</p>
            )}
          </div>
        </div>
      </div>

      {analytics.stalls.length > 0 && (
        <div className="rounded-2xl border border-ember/25 bg-ember/[0.05] p-5">
          <div className="eyebrow text-ember">stalls to fix</div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {analytics.stalls.map((stall) => (
              <div key={`${stall.kind}-${stall.id}`} className="rounded-xl border border-ember/20 bg-card px-4 py-3">
                <div className="text-[11.5px] font-medium">{stall.title}</div>
                <div className="mt-0.5 text-[10.5px] text-mute">{stall.detail}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
