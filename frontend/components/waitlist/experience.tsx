"use client";

import { ArrowRight, Check, Loader2, Mail, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ProgressRing, Sparkline } from "@/components/charts";
import { CopyButton } from "@/components/copy-button";
import { Countdown } from "@/components/countdown";
import { ShareRow } from "@/components/waitlist/join-form";
import { Pill } from "@/components/ui-bits";
import { formatNumber, timeAgo } from "@/lib/format";
import type { PublicProject } from "@/lib/types";
import { useWaitlist } from "@/lib/use-waitlist";
import { cn } from "@/lib/utils";

export function WaitlistExperience({ project }: { project: PublicProject }) {
  const { status, result, loading, checking, error, join, refresh } = useWaitlist(project.slug);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const accent = project.accent || "#C8FF4D";
  const joined = result && !result.needs_confirm && status;
  const pending = result?.needs_confirm && (!status || status.status === "pending");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    await join({ email: email.trim(), name: name.trim(), source: "public-page" });
  }

  async function checkConfirmed() {
    setRefreshing(true);
    const next = await refresh();
    setRefreshing(false);
    if (next && next.status === "pending") toast("Not confirmed yet — check your inbox.");
    else if (next) toast.success("Confirmed. Welcome to the loop.");
  }

  const nextMilestone = status?.milestones.find((m) => !m.unlocked);
  const progress = nextMilestone
    ? Math.min(100, (status!.referral_count / Math.max(1, nextMilestone.threshold)) * 100)
    : status
      ? 100
      : 0;

  return (
    <div className="mx-auto w-full max-w-[1180px] px-5 pb-20 pt-6 sm:px-8">
      <div className="grid items-start gap-10 lg:grid-cols-[1.03fr_0.97fr] lg:gap-14">
        <div className="pt-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-card px-3 py-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-ember animate-pulse-soft" />
            <span className="eyebrow text-[9px] text-mute">
              {project.next_wave
                ? `wave ${String(project.next_wave.wave).padStart(2, "0")} · ${project.next_wave.name}`
                : "private beta · the loop is open"}
            </span>
          </div>

          <h1 className="display mt-6 text-[clamp(2.7rem,5.4vw,4.8rem)]">
            {project.headline}
          </h1>
          <p className="mt-5 max-w-[520px] text-[15px] leading-relaxed text-mute">
            {project.subheadline}
          </p>

          <div className="mt-8 max-w-[540px]">
            {pending ? (
              <div className="rounded-2xl border border-line bg-card p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lime text-ink">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-[14px] font-semibold">One click to lock your spot</div>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-mute">
                      We sent a confirmation to <span className="font-medium text-ink">{email}</span>.
                      Confirm it and your referral link appears here.
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        onClick={checkConfirmed}
                        disabled={refreshing}
                        className="btn-lime inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12px] font-semibold"
                      >
                        {refreshing ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5" />
                        )}
                        I&apos;ve confirmed
                      </button>
                      <span className="text-[11px] text-mute">Check spam if it&apos;s missing.</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : joined ? (
              <div className="rounded-2xl border border-lime-deep/30 bg-lime/25 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="eyebrow text-ink/55">you&apos;re in the loop</div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="display text-[42px]">
                        #{formatNumber(joined.position)}
                      </span>
                      <span className="text-[12px] text-mute">of {formatNumber(status.queue_size)}</span>
                    </div>
                    <p className="mt-1 max-w-sm text-[12.5px] text-mute">
                      {project.success_message}
                    </p>
                  </div>
                  <Pill tone="dark">{result.ref_code}</Pill>
                </div>
                <div className="mt-4 rounded-lg border border-ink/10 bg-paper/70 px-3 py-2">
                  <div className="mono truncate text-[11px] text-ink/65">{result.referral_link}</div>
                </div>
                <div className="mt-3">
                  <ShareRow url={result.referral_link} name={project.name} />
                </div>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="space-y-2">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="First name"
                    className="h-12 w-full rounded-xl border border-line bg-card px-4 text-[14px] outline-none transition-colors placeholder:text-mute/70 focus:border-ink sm:w-[150px]"
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="h-12 w-full flex-1 rounded-xl border border-line bg-card px-4 text-[14px] outline-none transition-colors placeholder:text-mute/70 focus:border-ink"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-lime inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-[13px] font-semibold"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        Join the loop <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
                {error && <p className="text-[12px] text-ember">{error}</p>}
                <p className="text-[11px] text-mute">
                  One email when your wave opens. Unsubscribe anytime. Every confirmed invite
                  moves you up.
                </p>
              </form>
            )}
          </div>

          <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-line pt-5">
            <div>
              <div className="display text-[26px]">{formatNumber(project.waitlist_count)}</div>
              <div className="eyebrow mt-1 text-[8px] text-mute">in the loop</div>
            </div>
            <div>
              <div className="display text-[26px] text-ember">+{formatNumber(project.growth_7d)}</div>
              <div className="eyebrow mt-1 text-[8px] text-mute">joined this week</div>
            </div>
            <div>
              <div className="display text-[26px]">
                {project.leaderboard[0]?.referrals ?? 0}
              </div>
              <div className="eyebrow mt-1 text-[8px] text-mute">top referrer invites</div>
            </div>
            {project.launch_at && (
              <div>
                <Countdown date={project.launch_at} compact className="text-[13px]" />
                <div className="eyebrow mt-1 text-[8px] text-mute">until doors open</div>
              </div>
            )}
          </div>

          {project.recent_joins.length > 0 && (
            <div className="mt-6 flex items-center gap-3 overflow-hidden">
              <span className="eyebrow shrink-0 text-[8px] text-mute">just joined</span>
              <div className="flex gap-2 overflow-hidden">
                {project.recent_joins.slice(0, 4).map((j, i) => (
                  <span
                    key={i}
                    className="shrink-0 rounded-full border border-line bg-card px-2.5 py-1 text-[10.5px] text-mute"
                  >
                    {j.name}
                    {j.country ? ` · ${j.country}` : ""}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-6">
          {checking ? (
            <div className="h-[520px] animate-pulse rounded-3xl border border-line bg-card" />
          ) : joined && status ? (
            <YourLoop project={project} accent={accent} status={status} progress={progress} />
          ) : (
            <QueueCard project={project} accent={accent} />
          )}
        </div>
      </div>

      <QueueExplainer />
      <MilestoneLadder project={project} accent={accent} status={status} />
      <LeaderboardSection project={project} />
    </div>
  );
}

function YourLoop({
  project,
  accent,
  status,
  progress,
}: {
  project: PublicProject;
  accent: string;
  status: NonNullable<ReturnType<typeof useWaitlist>["status"]>;
  progress: number;
}) {
  const next = status.milestones.find((m) => !m.unlocked);
  return (
    <div className="overflow-hidden rounded-3xl border border-ink/12 bg-paper-2 shadow-[0_30px_80px_-50px_rgba(13,13,15,0.6)]">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <div className="eyebrow flex items-center gap-2 text-mute">
          <span className="h-1.5 w-1.5 rounded-full bg-lime-deep animate-pulse-soft" /> your loop
        </div>
        <span className="mono text-[9px] tracking-[0.14em] text-mute">{status.ref_code}</span>
      </div>

      <div className="px-5 pb-5 pt-6">
        <div className="flex flex-col items-center">
          <ProgressRing value={progress} size={172} stroke={10} color={accent}>
            <div className="display text-[46px] leading-none">
              {status.position ? `#${formatNumber(status.position)}` : "—"}
            </div>
            <div className="mt-1 text-[10.5px] text-mute">of {formatNumber(status.queue_size)}</div>
          </ProgressRing>
          <div className="mt-3 flex items-center gap-2">
            <Pill tone="lime">
              <Sparkles className="h-3 w-3" /> {status.referral_count}{" "}
              {status.referral_count === 1 ? "referral" : "referrals"}
            </Pill>
            {status.invites_open && <Pill tone="ember">invite open</Pill>}
          </div>
        </div>

        {status.invites_open && status.invite_url && (
          <a
            href={status.invite_url}
            className="mt-5 flex items-center justify-between gap-3 rounded-xl bg-ember px-4 py-3 text-paper transition-opacity hover:opacity-90"
          >
            <div>
              <div className="eyebrow text-[8px] text-paper/60">your seat is ready</div>
              <div className="text-[12.5px] font-semibold">Claim your early access</div>
            </div>
            <ArrowRight className="h-4 w-4" />
          </a>
        )}

        <div className="mt-5 grid grid-cols-3 divide-x divide-line rounded-xl border border-line bg-card">
          {[
            ["referrals", status.referral_count],
            ["jump / invite", `+${status.jump_per_referral}`],
            ["in queue", formatNumber(status.queue_size)],
          ].map(([label, value]) => (
            <div key={String(label)} className="px-2 py-3 text-center">
              <div className="mono text-[15px]">{value}</div>
              <div className="eyebrow mt-1 text-[7.5px] text-mute">{label}</div>
            </div>
          ))}
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="eyebrow text-[8px] text-mute">your referral link</span>
            <CopyButton value={status.referral_link} label="Copy" />
          </div>
          <div className="truncate rounded-lg border border-line bg-paper px-3 py-2 font-mono text-[10.5px] text-mute">
            {status.referral_link}
          </div>
          <div className="mt-2">
            <ShareRow url={status.referral_link} name={project.name} />
          </div>
        </div>

        {next && (
          <div className="mt-5 rounded-xl border border-ink bg-ink p-4 text-paper">
            <div className="flex items-center justify-between">
              <div className="eyebrow text-[8px] text-paper/40">next milestone</div>
              <span className="mono text-[9px] text-lime">
                {status.referral_count} / {next.threshold}
              </span>
            </div>
            <div className="mt-2 text-[13px] font-medium">
              {next.emoji} {next.title}
            </div>
            <div className="mt-1 text-[11px] text-paper/45">
              {next.remaining === 1
                ? "One invite away."
                : `${next.remaining} invites away.`}{" "}
              {next.reward}
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-lime transition-all duration-700"
                style={{ width: `${Math.max(3, progress)}%` }}
              />
            </div>
          </div>
        )}

        {status.referrals.length > 0 && (
          <div className="mt-5">
            <div className="eyebrow mb-2 text-[8px] text-mute">people you brought in</div>
            <div className="space-y-1">
              {status.referrals.slice(0, 5).map((r, i) => (
                <div key={i} className="flex items-center gap-2.5 rounded-lg px-1 py-1.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink text-[9px] font-semibold text-paper">
                    {r.name.slice(0, 1)}
                  </span>
                  <span className="flex-1 text-[11.5px]">{r.name}</span>
                  <span className="mono text-[9px] text-mute">{timeAgo(r.joined_at)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function QueueCard({ project, accent }: { project: PublicProject; accent: string }) {
  const wave = project.next_wave;
  const seatsLeft = wave ? Math.max(0, wave.seats - wave.filled) : null;
  return (
    <div className="relative overflow-hidden rounded-3xl border border-ink bg-ink p-5 text-paper shadow-[0_40px_100px_-50px_rgba(13,13,15,0.8)]">
      <div className="pointer-events-none absolute inset-0 grid-bg-dark opacity-40" />
      <div className="relative flex items-center justify-between">
        <div className="eyebrow flex items-center gap-2 text-paper/45">
          <span className="h-1.5 w-1.5 rounded-full bg-ember animate-pulse-soft" /> the queue
        </div>
        <span className="mono text-[9px] tracking-[0.14em] text-paper/30">
          {project.slug}/live
        </span>
      </div>

      <div className="relative mt-5 flex items-end justify-between">
        <div>
          <div className="display text-[58px] leading-none tnum">
            {formatNumber(project.waitlist_count)}
          </div>
          <div className="mt-1 text-[11px] text-paper/40">people in line</div>
        </div>
        <Pill tone="lime">+{formatNumber(project.growth_7d)} this week</Pill>
      </div>

      <div className="relative mt-4 rounded-xl border border-white/10 bg-white/[0.03] px-2 pb-1 pt-2">
        <Sparkline values={project.trend} className="h-16" color={accent} fill />
      </div>

      <div className="relative mt-5 flex items-center justify-between">
        <span className="eyebrow text-[8px] text-paper/30">top of the loop</span>
        <span className="eyebrow text-[8px] text-paper/30">invites</span>
      </div>
      <div className="relative mt-2 space-y-1">
        {project.leaderboard.map((row) => (
          <div
            key={row.rank}
            className={cn(
              "flex items-center gap-3 rounded-lg px-2 py-2",
              row.rank === 1 ? "bg-lime/10" : "",
            )}
          >
            <span className="mono w-4 text-[10px] text-paper/30">0{row.rank}</span>
            <span
              className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full text-[9px] font-semibold",
                row.rank === 1 ? "bg-lime text-ink" : "bg-white/10 text-paper",
              )}
            >
              {row.name.slice(0, 1)}
            </span>
            <span className="flex-1 text-[12px]">{row.name}</span>
            <span className="mono text-[11px] text-paper/60">{row.referrals}</span>
          </div>
        ))}
      </div>

      <div className="relative mt-4 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-3">
        <div>
          <div className="eyebrow text-[8px] text-paper/35">next wave</div>
          <div className="text-[11.5px] font-medium">
            {wave ? `${wave.name}` : "Wave 02 — The Loop"}
          </div>
        </div>
        <div className="text-right">
          <div className="mono text-[13px] text-lime">
            {seatsLeft !== null ? (seatsLeft > 0 ? seatsLeft : "full") : 250}
          </div>
          <div className="eyebrow text-[7px] text-paper/35">
            {seatsLeft !== null && seatsLeft <= 0 ? "wave full" : "seats left"}
          </div>
        </div>
      </div>

      <div className="relative mt-4 space-y-2">
        {project.milestones.slice(0, 3).map((m) => (
          <div key={m.id} className="flex items-center gap-2 text-[10.5px] text-paper/45">
            <span className="text-lime">{m.emoji}</span>
            <span className="flex-1 truncate">{m.title}</span>
            <span className="mono text-[9px]">{m.threshold} invites</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function QueueExplainer() {
  return (
    <div className="mt-20 border-t border-line pt-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="eyebrow text-mute">the mechanism</div>
          <h2 className="display mt-3 text-[clamp(1.8rem,3vw,2.6rem)]">
            How the queue <span className="serif-accent">moves.</span>
          </h2>
        </div>
        <p className="max-w-sm text-[12.5px] leading-relaxed text-mute">
          Not a raffle. Not a lottery. A transparent queue where every confirmed invite changes
          your rank immediately.
        </p>
      </div>
      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {[
          ["01", "Join", "Confirm your email and take your place in line. Your position is public and live."],
          ["02", "Share", "Send your link. Every person who confirms through it is credited to you."],
          ["03", "Jump", "Each referral lifts you above everyone with fewer invites. Milestones unlock on the way."],
        ].map(([n, title, copy]) => (
          <div key={n} className="rounded-2xl border border-line bg-card p-5">
            <div className="mono text-[10px] text-mute">{n}</div>
            <div className="mt-3 text-[16px] font-semibold tracking-[-0.02em]">{title}</div>
            <p className="mt-1.5 text-[12px] leading-relaxed text-mute">{copy}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function MilestoneLadder({
  project,
  accent,
  status,
}: {
  project: PublicProject;
  accent: string;
  status: ReturnType<typeof useWaitlist>["status"];
}) {
  if (project.milestones.length === 0) return null;
  return (
    <div className="mt-16">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="eyebrow text-mute">milestone drops</div>
          <h2 className="display mt-3 text-[clamp(1.8rem,3vw,2.6rem)]">
            Reasons to <span className="serif-accent">share again.</span>
          </h2>
        </div>
        <span className="text-[12px] text-mute">
          Unlocked automatically as your confirmed invites land.
        </span>
      </div>
      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {project.milestones.map((m, i) => {
          const unlocked = status ? status.referral_count >= m.threshold : false;
          const isNext = status ? !unlocked && i === project.milestones.findIndex((x) => status.referral_count < x.threshold) : false;
          return (
            <div
              key={m.id}
              className={cn(
                "relative overflow-hidden rounded-2xl border p-5 transition-colors",
                unlocked
                  ? "border-ink bg-ink text-paper"
                  : isNext
                    ? "border-ink/40 bg-card"
                    : "border-line bg-card/60",
              )}
            >
              <div className="flex items-start justify-between">
                <span
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-lg text-[15px]",
                    unlocked ? "bg-lime text-ink" : "bg-ink text-paper",
                  )}
                >
                  {m.emoji}
                </span>
                {unlocked ? (
                  <Pill tone="lime">unlocked</Pill>
                ) : isNext ? (
                  <Pill tone="ember">next</Pill>
                ) : (
                  <span className="mono text-[9px] text-mute">{m.threshold} invites</span>
                )}
              </div>
              <div className="mt-4 text-[13.5px] font-semibold">{m.title}</div>
              <div className={cn("mt-1 text-[11.5px] leading-relaxed", unlocked ? "text-paper/50" : "text-mute")}>
                {m.description || m.reward}
              </div>
              {status && (
                <div className="mt-4">
                  <div className="h-1 overflow-hidden rounded-full bg-ink/10">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, ((status?.referral_count ?? 0) / Math.max(1, m.threshold)) * 100)}%`,
                        background: unlocked ? accent : "#0D0D0F",
                      }}
                    />
                  </div>
                  <div className={cn("mono mt-1.5 text-[9px]", unlocked ? "text-paper/40" : "text-mute")}>
                    {Math.min(status?.referral_count ?? 0, m.threshold)} / {m.threshold}
                  </div>
                </div>
              )}
              {!status && (
                <div className="mt-4">
                  <div className="h-1 overflow-hidden rounded-full bg-ink/10">
                    <div className="h-full w-0 rounded-full bg-ink" />
                  </div>
                  <div className="mono mt-1.5 text-[9px] text-mute">0 / {m.threshold}</div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LeaderboardSection({ project }: { project: PublicProject }) {
  if (project.leaderboard.length === 0) return null;
  return (
    <div className="mt-16 grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
      <div className="rounded-2xl border border-line bg-card p-6">
        <div className="eyebrow text-mute">the invite economy</div>
        <h3 className="display mt-3 text-[26px]">Top of the loop.</h3>
        <p className="mt-2 text-[12px] leading-relaxed text-mute">
          These are the people compounding hardest. The leaderboard is public, the positions are
          real, and every name earned its place one confirmed invite at a time.
        </p>
        <div className="mt-6 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-line bg-line">
          {[
            ["top referrer", `${project.leaderboard[0].referrals} invites`],
            ["k-factor", project.k_factor.toFixed(2)],
            ["this week", `+${project.growth_7d}`],
          ].map(([label, value]) => (
            <div key={label} className="bg-paper-2 px-2 py-3 text-center">
              <div className="mono text-[13px]">{value}</div>
              <div className="eyebrow mt-1 text-[7px] text-mute">{label}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-2xl border border-line bg-paper-2 p-3">
        {project.leaderboard.map((row) => (
          <div
            key={row.rank}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-3",
              row.rank === 1 ? "bg-lime/30" : "",
            )}
          >
            <span className="mono w-5 text-[11px] text-mute">{row.rank}</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-[10px] font-semibold text-paper">
              {row.name.slice(0, 1)}
            </span>
            <span className="flex-1 text-[13px] font-medium">{row.name}</span>
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-ink/10">
              <div
                className="h-full rounded-full bg-ink"
                style={{
                  width: `${Math.min(100, (row.referrals / Math.max(1, project.leaderboard[0].referrals)) * 100)}%`,
                }}
              />
            </div>
            <span className="mono w-8 text-right text-[11px]">{row.referrals}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
