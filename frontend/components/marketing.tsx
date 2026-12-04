import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  Layers,
  Mail,
  Plus,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import { Logo } from "@/components/brand";
import { AreaChart, FunnelBars, ProgressRing, Sparkline } from "@/components/charts";
import { Countdown } from "@/components/countdown";
import { JoinForm } from "@/components/waitlist/join-form";
import { Eyebrow, Pill, SectionHeading } from "@/components/ui-bits";
import { formatNumber } from "@/lib/format";
import type { PublicProject } from "@/lib/types";
import { cn } from "@/lib/utils";

export const FALLBACK: PublicProject = {
  slug: "waitloop",
  name: "Waitloop",
  tagline: "The waitlist that grows itself.",
  description: "",
  headline: "The waitlist that grows itself.",
  subheadline:
    "Join the loop. Every friend who joins through your link moves you up the queue — not by a little. By everyone with fewer invites.",
  success_message: "You're in the loop. Share your link to jump the queue.",
  accent: "#C6FF4F",
  launch_at: null,
  seats_total: 1000,
  waitlist_count: 1842,
  confirmed_count: 1842,
  spots_claimed: 1842,
  referral_jump: 50,
  growth_7d: 312,
  trend: [22, 28, 26, 34, 31, 44, 41, 52, 48, 61, 58, 74, 69, 88],
  k_factor: 0.62,
  next_wave: null,
  milestones: [],
  leaderboard: [
    { rank: 1, name: "Maya", referrals: 42, is_you: false },
    { rank: 2, name: "Theo", referrals: 31, is_you: false },
    { rank: 3, name: "Nina", referrals: 27, is_you: false },
  ],
  recent_joins: [],
  is_open: true,
};

export function MarketingNav() {
  return (
    <header className="relative z-20">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between px-5 py-5 sm:px-8">
        <Logo inverted />
        <nav className="hidden items-center gap-8 text-[13px] text-paper/60 md:flex">
          <a href="#how" className="transition-colors hover:text-paper">
            How it works
          </a>
          <a href="#analytics" className="transition-colors hover:text-paper">
            Analytics
          </a>
          <a href="#dogfood" className="transition-colors hover:text-paper">
            Live example
          </a>
          <a href="#faq" className="transition-colors hover:text-paper">
            FAQ
          </a>
        </nav>
        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="hidden rounded-lg px-3 py-2 text-[13px] text-paper/70 transition-colors hover:text-paper sm:block"
          >
            Log in
          </Link>
          <Link
            href="/register"
            className="btn-lime inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[12.5px] font-semibold"
          >
            Start a loop <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </header>
  );
}

export function Hero({ project }: { project: PublicProject }) {
  const avatars = project.leaderboard.slice(0, 4);
  return (
    <section className="relative overflow-hidden bg-ink text-paper">
      <div className="pointer-events-none absolute inset-0 grid-bg-dark opacity-60" />
      <div className="pointer-events-none absolute -right-40 -top-56 h-[720px] w-[720px] rounded-full border border-white/[0.07]" />
      <div className="pointer-events-none absolute -right-24 -top-40 h-[560px] w-[560px] rounded-full border border-white/[0.09]" />
      <div className="pointer-events-none absolute -right-8 -top-24 h-[400px] w-[400px] rounded-full border border-lime/20" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink to-transparent" />

      <MarketingNav />

      <div className="relative mx-auto max-w-[1240px] px-5 pb-16 pt-10 sm:px-8 sm:pt-16">
        <div className="grid items-center gap-14 lg:grid-cols-[1.04fr_0.96fr] lg:gap-10">
          <div className="animate-rise">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-lime animate-pulse-soft" />
              <span className="eyebrow text-paper/60">private beta · cohort 01</span>
            </div>

            <h1 className="display mt-7 text-[clamp(3.1rem,6.6vw,5.9rem)] text-paper">
              The waitlist
              <br />
              that <span className="serif-accent text-lime">grows itself.</span>
            </h1>

            <p className="mt-6 max-w-[480px] text-[15.5px] leading-relaxed text-paper/55">
              Waitloop turns a static queue into a compounding acquisition channel. Referral
              queue jumps, invite waves by cohort, milestone drops, and lifecycle nudges that keep
              demand warm until launch.
            </p>

            <div className="mt-8 max-w-[520px]">
              <JoinForm
                slug={project.slug}
                projectName={project.name}
                accent={project.accent}
                variant="dark"
                source="landing-hero"
                successMessage={project.success_message}
              />
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <div className="flex -space-x-2">
                {avatars.map((a) => (
                  <div
                    key={a.rank}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-ink bg-paper/10 text-[10px] font-semibold text-paper backdrop-blur"
                  >
                    {a.name.slice(0, 1)}
                  </div>
                ))}
                <div className="flex h-8 w-8 items-center justify-center rounded-full border border-ink bg-lime text-[10px] font-bold text-ink">
                  +
                </div>
              </div>
              <div className="text-[12px] leading-tight text-paper/45">
                <span className="font-medium text-paper">
                  {formatNumber(project.growth_7d)} joined this week
                </span>
                <br />
                {formatNumber(project.waitlist_count)} in the loop
              </div>
              <div className="hidden h-8 w-px bg-white/10 sm:block" />
              <div className="hidden text-[12px] leading-tight text-paper/45 sm:block">
                <span className="font-medium text-paper">Every referral</span>
                <br />
                moves you above the line
              </div>
            </div>
          </div>

          <div className="animate-rise" style={{ ["--delay" as string]: "140ms" }}>
            <LiveLoopCard project={project} />
          </div>
        </div>

        <div className="mt-20 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-4">
          {[
            ["Referral queue jumps", "Rank, not raffle"],
            ["Cohort invite waves", "Scarcity on purpose"],
            ["Milestone drops", "Reward the loop"],
            ["Launch analytics", "Queue → revenue"],
          ].map(([title, sub]) => (
            <div key={title} className="bg-ink px-5 py-4">
              <div className="text-[12.5px] font-medium text-paper">{title}</div>
              <div className="eyebrow mt-1 text-[9px] text-paper/35">{sub}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function LiveLoopCard({ project }: { project: PublicProject }) {
  const wave = project.next_wave;
  const seatsLeft = wave ? Math.max(0, wave.seats - wave.filled) : null;
  return (
    <div className="relative mx-auto w-full max-w-[470px]">
      <div className="absolute -inset-3 rounded-[34px] border border-white/[0.08]" />
      <div className="absolute -inset-7 rounded-[46px] border border-white/[0.04]" />

      <div className="relative -rotate-[1.4deg] rounded-[26px] border border-white/20 bg-paper p-5 text-ink shadow-[0_50px_120px_-30px_rgba(0,0,0,0.9)] transition-transform duration-500 hover:rotate-0">
        <div className="flex items-center justify-between">
          <div className="eyebrow flex items-center gap-2 text-mute">
            <span className="h-1.5 w-1.5 rounded-full bg-ember animate-pulse-soft" /> live queue
          </div>
          <span className="mono text-[9px] tracking-[0.14em] text-mute">
            {project.slug}/loop
          </span>
        </div>

        <div className="mt-4 flex items-end justify-between">
          <div>
            <div className="display text-[54px] leading-none tnum">
              {formatNumber(project.waitlist_count)}
            </div>
            <div className="mt-1 text-[11px] text-mute">people in line</div>
          </div>
          <div className="text-right">
            <Pill tone="lime">+{formatNumber(project.growth_7d)} this week</Pill>
            <div className="mono mt-2 text-[9px] tracking-[0.1em] text-mute">
              K-FACTOR {project.k_factor.toFixed(2)}
            </div>
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-line/70 bg-paper-2 px-2 pb-1 pt-2">
          <Sparkline values={project.trend} className="h-16" fill color="#0D0D0F" />
        </div>

        <div className="mt-4 flex items-center justify-between">
          <span className="eyebrow text-[9px] text-mute">top of the loop</span>
          <span className="eyebrow text-[9px] text-mute">referrals</span>
        </div>
        <div className="mt-2 space-y-1.5">
          {project.leaderboard.slice(0, 3).map((row) => (
            <div
              key={row.rank}
              className={cn(
                "flex items-center gap-3 rounded-lg px-2 py-1.5",
                row.rank === 1 ? "bg-lime/35" : "bg-transparent",
              )}
            >
              <span className="mono w-4 text-[10px] text-mute">0{row.rank}</span>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink text-[9px] font-semibold text-paper">
                {row.name.slice(0, 1)}
              </span>
              <span className="flex-1 text-[12px] font-medium">{row.name}</span>
              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-ink/10">
                <div
                  className="h-full rounded-full bg-ink"
                  style={{
                    width: `${Math.min(100, (row.referrals / Math.max(1, project.leaderboard[0]?.referrals || 1)) * 100)}%`,
                  }}
                />
              </div>
              <span className="mono w-5 text-right text-[10px]">{row.referrals}</span>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-ink px-3 py-2.5 text-paper">
          <div className="min-w-0">
            <div className="eyebrow text-[8px] text-paper/40">next wave</div>
            <div className="truncate text-[11.5px] font-medium">
              {wave ? `${wave.name} · ${seatsLeft && seatsLeft > 0 ? `${seatsLeft} seats` : "full"}` : "Wave 02 · 250 seats"}
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-lime" />
        </div>
      </div>

      <div className="absolute -right-3 -top-5 hidden rotate-[2deg] items-center gap-2 rounded-full border border-white/15 bg-ink-2 px-3 py-1.5 shadow-2xl sm:flex">
        <span className="h-1.5 w-1.5 rounded-full bg-lime animate-pulse-soft" />
        <span className="text-[10px] text-paper/60">
          referral landed · <span className="font-medium text-lime">+214 spots</span>
        </span>
      </div>
    </div>
  );
}

const MARQUEE = [
  "referral queue jumps",
  "cohort invite waves",
  "milestone drops",
  "lifecycle nudges",
  "launch analytics",
  "controlled scarcity",
];

export function Marquee() {
  const items = [...MARQUEE, ...MARQUEE, ...MARQUEE, ...MARQUEE];
  return (
    <div className="relative overflow-hidden border-y border-ink/10 bg-lime py-3">
      <div className="flex w-max animate-marquee items-center gap-8 whitespace-nowrap">
        {items.map((item, i) => (
          <div key={i} className="flex items-center gap-8">
            <span className="eyebrow text-[10px] font-medium text-ink/80">{item}</span>
            <span className="text-[10px] text-ink/35">✦</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LeakSection() {
  return (
    <section className="relative overflow-hidden border-b border-line">
      <div className="mx-auto grid max-w-[1240px] gap-14 px-5 py-20 sm:px-8 lg:grid-cols-[0.95fr_1.05fr] lg:py-28">
        <div>
          <Eyebrow dot>The leak</Eyebrow>
          <h2 className="display mt-4 max-w-md text-[clamp(2.2rem,4.2vw,3.6rem)]">
            A static waitlist is a <span className="serif-accent">countdown</span> to silence.
          </h2>
          <p className="mt-5 max-w-md text-[14.5px] leading-relaxed text-mute">
            Most waitlists collect an email and then go quiet. There is no reason to invite a
            friend, no visible progress, and no signal until launch day. By then, the demand has
            cooled and the list is just a spreadsheet.
          </p>
          <div className="mt-8 space-y-3">
            {[
              ["Signup, silence, launch", "No reason to come back between confirmation and day one."],
              ["A queue you can't see", "Position is hidden, so sharing feels like a favour, not a lever."],
              ["Demand goes cold", "The list peaks at signup and decays every week after."],
            ].map(([title, sub], i) => (
              <div key={title} className="flex gap-4 border-t border-line pt-3">
                <span className="mono pt-0.5 text-[10px] text-mute">0{i + 1}</span>
                <div>
                  <div className="text-[13.5px] font-medium">{title}</div>
                  <div className="mt-0.5 text-[12.5px] text-mute">{sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-line bg-card p-5">
            <div className="flex items-center justify-between">
              <Eyebrow>static waitlist</Eyebrow>
              <Pill tone="muted">flat</Pill>
            </div>
            <div className="mt-8">
              <Sparkline values={[18, 22, 19, 20, 18, 17, 18, 16, 15, 16, 14, 13]} className="h-24" color="#6B675C" />
            </div>
            <div className="mt-4 flex items-end justify-between">
              <div className="display text-[34px] text-mute">1.0×</div>
              <div className="text-[11px] text-mute">no compounding</div>
            </div>
            <p className="mt-3 border-t border-line pt-3 text-[11.5px] leading-relaxed text-mute">
              Signups arrive one at a time. Every week, attention leaks out of the list.
            </p>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-ink bg-ink p-5 text-paper">
            <div className="absolute inset-0 grid-bg-dark opacity-40" />
            <div className="relative flex items-center justify-between">
              <Eyebrow className="text-paper/50">with waitloop</Eyebrow>
              <Pill tone="lime">compounds</Pill>
            </div>
            <div className="relative mt-8">
              <Sparkline
                values={[8, 11, 14, 13, 19, 24, 29, 38, 44, 57, 72, 91]}
                className="h-24"
                color="#C8FF4D"
                fill
              />
            </div>
            <div className="relative mt-4 flex items-end justify-between">
              <div className="display text-[34px] text-lime">4.8×</div>
              <div className="text-[11px] text-paper/45">referral-driven</div>
            </div>
            <p className="relative mt-3 border-t border-white/10 pt-3 text-[11.5px] leading-relaxed text-paper/50">
              Every invite moves the inviter up. The queue becomes the reason to share.
            </p>
          </div>

          <div className="sm:col-span-2 rounded-2xl border border-line bg-paper-2 p-5">
            <div className="grid grid-cols-3 divide-x divide-line">
              {[
                ["Queue → invite", "position is the incentive"],
                ["Invite → wave", "scarcity is the reward"],
                ["Wave → revenue", "the loop is measured"],
              ].map(([a, b]) => (
                <div key={a} className="px-4 first:pl-0 last:pr-0">
                  <div className="eyebrow text-[8px] text-mute">{a}</div>
                  <div className="mt-1 text-[11.5px] font-medium">{b}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HowItWorks() {
  return (
    <section id="how" className="border-b border-line">
      <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeading
            eyebrow="The mechanism"
            title={
              <>
                Four loops that turn
                <br />
                waiting into <span className="serif-accent">wanting.</span>
              </>
            }
          />
          <p className="max-w-xs text-[13px] leading-relaxed text-mute">
            Not growth hacks. A coherent set of incentives that make the wait itself the product.
          </p>
        </div>

        <div className="mt-14 grid gap-4 md:grid-cols-2">
          <FeatureCard
            index="01"
            icon={<Zap className="h-4 w-4" />}
            title="Referral queue jumps"
            description="Every confirmed invite moves the referrer above everyone with fewer referrals. Position is public, movement is instant, and the incentive is structural — not a coupon."
          >
            <div className="rounded-xl border border-line bg-card p-4">
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <div className="rounded-lg border border-line bg-paper px-2 py-2.5 text-center">
                  <div className="eyebrow text-[7px] text-mute">before</div>
                  <div className="mono mt-1 text-[18px] text-mute">#412</div>
                </div>
                <ArrowRight className="h-4 w-4 text-mute" />
                <div className="rounded-lg border border-ink bg-lime px-2 py-2.5 text-center">
                  <div className="eyebrow text-[7px] text-ink/55">after 3 invites</div>
                  <div className="mono mt-1 text-[18px] text-ink">#118</div>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                <span className="text-[10.5px] text-mute">
                  jumped <span className="font-medium text-ink">294 spots</span>
                </span>
                <span className="mono text-[9px] text-lime-deep">↑ compounding</span>
              </div>
            </div>
          </FeatureCard>

          <FeatureCard
            index="02"
            icon={<Layers className="h-4 w-4" />}
            title="Cohort invite waves"
            description="Release access in deliberate waves with fixed seats. Waitloop fills each cohort by referral rank, sends the invites, and releases unclaimed seats back into the queue."
          >
            <div className="rounded-xl border border-line bg-card p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11.5px] font-medium">Founding 100</span>
                <span className="mono text-[10px] text-mute">84 / 100</span>
              </div>
              <div className="mt-3 grid grid-cols-10 gap-1">
                {Array.from({ length: 30 }).map((_, i) => (
                  <div
                    key={i}
                    className={cn(
                      "aspect-square rounded-[3px]",
                      i < 22 ? "bg-ink" : i < 25 ? "bg-lime" : "bg-ink/10",
                    )}
                  />
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                <span className="text-[10.5px] text-mute">Wave 02 opens next</span>
                <span className="mono text-[10px] text-ember">250 seats</span>
              </div>
            </div>
          </FeatureCard>

          <FeatureCard
            index="03"
            icon={<Sparkles className="h-4 w-4" />}
            title="Milestone drops"
            description="Reward the loop at thresholds that matter. Badges, lifetime pricing, founder access — each drop is a reason to share again, and a moment worth telling people about."
          >
            <div className="rounded-xl border border-line bg-card p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11.5px] font-medium">Your ladder</span>
                <span className="mono text-[10px] text-mute">7 / 25</span>
              </div>
              <div className="relative mt-4 h-1.5 rounded-full bg-ink/10">
                <div className="absolute inset-y-0 left-0 w-[28%] rounded-full bg-ink" />
                {[28, 58, 86].map((p) => (
                  <div
                    key={p}
                    className="absolute top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border-2 border-card bg-ink"
                    style={{ left: `${p}%` }}
                  />
                ))}
              </div>
              <div className="mt-3 grid grid-cols-4 gap-1 text-center">
                {[
                  ["3", "Skip"],
                  ["10", "Badge"],
                  ["25", "40% off"],
                  ["50", "Inner"],
                ].map(([n, label], i) => (
                  <div key={n} className={cn("rounded-lg px-1 py-1.5", i < 2 ? "bg-lime/40" : "bg-paper")}>
                    <div className="mono text-[11px] font-semibold">{n}</div>
                    <div className="text-[8.5px] text-mute">{label}</div>
                  </div>
                ))}
              </div>
            </div>
          </FeatureCard>

          <FeatureCard
            index="04"
            icon={<Mail className="h-4 w-4" />}
            title="Lifecycle nudges"
            description="A quiet engine watches the queue and sends the right email at the right moment: no referral after a day, one invite from a milestone, an unclaimed seat, launch approaching. Rate-limited by design."
          >
            <div className="space-y-2">
              {[
                ["day 0", "Welcome + your position", true],
                ["day 1", "One share. 214 spots.", true],
                ["day 9", "Wave 02 is open", false],
                ["launch −3", "Three days. Your seat.", false],
              ].map(([day, label, done], i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="mono w-12 text-[9px] text-mute">{day}</span>
                  <div className={cn("h-2 w-2 rounded-full", done ? "bg-ink" : "border border-line bg-card")} />
                  <span className={cn("flex-1 text-[11.5px]", done ? "text-ink" : "text-mute")}>
                    {label}
                  </span>
                  {done && <Check className="h-3 w-3 text-lime-deep" />}
                </div>
              ))}
              <div className="mt-3 rounded-lg bg-paper px-3 py-2 text-[10.5px] text-mute">
                Suppression window: max 1 email / 20h · 2 / day
              </div>
            </div>
          </FeatureCard>
        </div>
      </div>
    </section>
  );
}

function FeatureCard({
  index,
  icon,
  title,
  description,
  children,
}: {
  index: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="card-lift group rounded-2xl border border-line bg-paper-2 p-6">
      <div className="flex items-start justify-between">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-card text-ink">
          {icon}
        </div>
        <span className="mono text-[10px] text-mute">{index}</span>
      </div>
      <h3 className="mt-5 text-[19px] font-semibold tracking-[-0.03em]">{title}</h3>
      <p className="mt-2 text-[13px] leading-relaxed text-mute">{description}</p>
      <div className="mt-6">{children}</div>
    </div>
  );
}

export function AnalyticsSection() {
  const series = Array.from({ length: 30 }).map((_, i) => ({
    date: `2026-11-${String(i + 1).padStart(2, "0")}`,
    joins: Math.round(20 + i * 3.2 + Math.sin(i / 2) * 8),
    referrals: Math.round(6 + i * 2.1 + Math.cos(i / 3) * 5),
  }));

  return (
    <section id="analytics" className="relative overflow-hidden bg-ink text-paper">
      <div className="pointer-events-none absolute inset-0 grid-bg-dark opacity-50" />
      <div className="relative mx-auto grid max-w-[1240px] gap-14 px-5 py-20 sm:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:py-28">
        <div className="lg:pt-6">
          <Eyebrow className="text-paper/40" dot>
            The proof
          </Eyebrow>
          <h2 className="display mt-4 text-[clamp(2.2rem,4.2vw,3.6rem)]">
            See which invites
            <br />
            <span className="serif-accent text-lime">compound.</span>
          </h2>
          <p className="mt-5 max-w-md text-[14px] leading-relaxed text-paper/50">
            Waitloop tracks the whole loop, not just the signup. Which referrers bring people who
            activate. Which cohort stalls. Which wave converts. Where the queue goes quiet.
          </p>
          <div className="mt-8 space-y-3">
            {[
              ["K-factor and cycle time", "Invites per subscriber, and how fast they arrive."],
              ["Cohort claim rates", "See exactly which wave is stalling and why."],
              ["Queue → activation → revenue", "One funnel from email to money."],
            ].map(([title, sub]) => (
              <div key={title} className="flex gap-3 border-t border-white/10 pt-3">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-lime" />
                <div>
                  <div className="text-[12.5px] font-medium text-paper">{title}</div>
                  <div className="text-[11.5px] text-paper/40">{sub}</div>
                </div>
              </div>
            ))}
          </div>
          <Link
            href="/register"
            className="btn-lime mt-9 inline-flex items-center gap-2 rounded-xl px-4 py-3 text-[12.5px] font-semibold"
          >
            Open your dashboard <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="relative">
          <div className="rounded-2xl border border-white/12 bg-[#131316] p-4 shadow-2xl sm:p-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-lime" />
                <span className="text-[11.5px] font-medium">waitloop / overview</span>
              </div>
              <div className="flex gap-1">
                {["Overview", "Cohorts", "Emails"].map((t, i) => (
                  <span
                    key={t}
                    className={cn(
                      "rounded-md px-2 py-1 text-[9.5px]",
                      i === 0 ? "bg-white/10 text-paper" : "text-paper/35",
                    )}
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                ["waitlist", "3,912", "+18.4%"],
                ["referrals", "1,284", "+22.1%"],
                ["K-factor", "1.42", "compounding"],
                ["revenue", "$18.4k", "activated"],
              ].map(([label, value, hint]) => (
                <div key={label} className="rounded-lg border border-white/10 bg-white/[0.03] p-2.5">
                  <div className="eyebrow text-[7.5px] text-paper/35">{label}</div>
                  <div className="mono mt-1.5 text-[16px] text-paper">{value}</div>
                  <div className="text-[8.5px] text-lime/70">{hint}</div>
                </div>
              ))}
            </div>

            <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.02] p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="eyebrow text-[8px] text-paper/35">joins vs referrals</span>
                <span className="mono text-[8px] text-paper/30">last 30 days</span>
              </div>
              <div className="[&_text]:fill-white/30">
                <AreaChart
                  data={series}
                  series={[
                    { key: "joins", color: "#C8FF4D", label: "Joins" },
                    { key: "referrals", color: "#FF5B35", label: "Referrals" },
                  ]}
                  height={160}
                  labels={false}
                  showGrid
                />
              </div>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                <div className="eyebrow mb-3 text-[8px] text-paper/35">funnel</div>
                <div className="[&_.text-mute]:text-paper/40">
                  <FunnelBars
                    stages={[
                      { stage: "Joined", count: 3912, key: "joined" },
                      { stage: "Confirmed", count: 3308, key: "confirmed" },
                      { stage: "Invited", count: 942, key: "invited" },
                      { stage: "Activated", count: 612, key: "activated" },
                    ]}
                    color="#C8FF4D"
                    dark
                  />
                </div>
              </div>
              <div className="rounded-xl border border-ember/25 bg-ember/[0.06] p-3">
                <div className="eyebrow text-[8px] text-ember/80">queue stall detected</div>
                <div className="mt-2 text-[12px] font-medium text-paper">
                  Wave 02 · 63 invites unclaimed
                </div>
                <p className="mt-1 text-[10.5px] leading-relaxed text-paper/40">
                  Claim rate 21% after 72h. Send a nudge or release the seats.
                </p>
                <div className="mt-3 flex gap-1.5">
                  <span className="rounded-md bg-ember px-2 py-1 text-[9px] font-semibold text-paper">
                    Nudge wave
                  </span>
                  <span className="rounded-md border border-white/10 px-2 py-1 text-[9px] text-paper/50">
                    Release
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function DogfoodSection({ project }: { project: PublicProject }) {
  return (
    <section id="dogfood" className="border-b border-line">
      <div className="mx-auto grid max-w-[1240px] gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:py-24">
        <div>
          <Eyebrow dot>This page is a waitlist</Eyebrow>
          <h2 className="display mt-4 text-[clamp(2.1rem,4vw,3.4rem)]">
            The product is
            <br />
            its own <span className="serif-accent">proof.</span>
          </h2>
          <p className="mt-5 max-w-md text-[14px] leading-relaxed text-mute">
            Every join on this page is a real Waitloop subscriber. The position, referral link,
            milestone ladder and leaderboard are the same components our customers embed on their
            own launch pages.
          </p>
          <div className="mt-7 max-w-[480px]">
            <JoinForm
              slug={project.slug}
              projectName={project.name}
              accent={project.accent}
              variant="light"
              source="landing-dogfood"
              showName
            />
          </div>
          <div className="mt-8 grid grid-cols-3 gap-4 border-t border-line pt-5">
            {[
              ["in line", formatNumber(project.waitlist_count)],
              ["this week", `+${formatNumber(project.growth_7d)}`],
              ["top referrer", `${project.leaderboard[0]?.referrals ?? 0} invites`],
            ].map(([label, value]) => (
              <div key={label}>
                <div className="display text-[26px]">{value}</div>
                <div className="eyebrow mt-1 text-[8px] text-mute">{label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-paper-2 p-6">
          <div className="flex items-center justify-between">
            <Eyebrow>The milestone ladder</Eyebrow>
            <Pill tone="lime">live</Pill>
          </div>
          <div className="mt-6 space-y-3">
            {(project.milestones.length
              ? project.milestones
              : [
                  { threshold: 3, title: "Skip the line", reward: "Queue boost", emoji: "↟", unlocked: false, description: "", id: "1", progress: 0, remaining: 3 },
                  { threshold: 10, title: "Founding member", reward: "Founding badge", emoji: "◆", unlocked: false, description: "", id: "2", progress: 0, remaining: 10 },
                  { threshold: 25, title: "Lifetime discount", reward: "40% lifetime discount", emoji: "✦", unlocked: false, description: "", id: "3", progress: 0, remaining: 25 },
                ]
            ).map((m, i) => (
              <div key={m.id} className="flex items-center gap-4 rounded-xl border border-line bg-card p-3.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink text-[14px] text-lime">
                  {m.emoji}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[12.5px] font-medium">{m.title}</span>
                    <span className="mono text-[10px] text-mute">{m.threshold} invites</span>
                  </div>
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-ink/10">
                    <div
                      className={cn("h-full rounded-full", i === 0 ? "bg-ember" : "bg-ink")}
                      style={{ width: `${Math.min(100, (m.progress / Math.max(1, m.threshold)) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 border-t border-line pt-4">
            <div className="flex items-center justify-between">
              <Eyebrow>Top of the queue</Eyebrow>
              <span className="mono text-[9px] text-mute">referrals</span>
            </div>
            <div className="mt-3 space-y-1">
              {project.leaderboard.slice(0, 4).map((row) => (
                <div key={row.rank} className="flex items-center gap-3 rounded-lg px-1 py-1.5">
                  <span className="mono w-4 text-[10px] text-mute">{row.rank}</span>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink text-[9px] font-semibold text-paper">
                    {row.name.slice(0, 1)}
                  </span>
                  <span className="flex-1 text-[12px]">{row.name}</span>
                  <span className="mono text-[11px]">{row.referrals}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const FAQS = [
  [
    "How is this different from a normal waitlist?",
    "A normal waitlist stores emails. Waitloop gives every subscriber a public position, a referral link that changes it, a milestone ladder, and a reason to come back before launch. The queue becomes the acquisition channel.",
  ],
  [
    "Do referrals count immediately?",
    "Only confirmed referrals count. Every subscriber double-opts in by default, and referral credit is applied when the invited person confirms their email. That keeps the queue honest and the analytics clean.",
  ],
  [
    "What is a cohort invite wave?",
    "Instead of opening the whole list at once, you release access in fixed-size waves. Waitloop fills each wave by referral rank, sends unique invite links, tracks claims, and releases unclaimed seats back to the queue.",
  ],
  [
    "Will the lifecycle emails annoy my list?",
    "The engine is deliberately quiet: a suppression window of 20 hours, a daily cap, and a small set of triggers. Every send is logged in the outbox, and every template is editable.",
  ],
  [
    "Can I use my own domain and email?",
    "Yes. Each project gets a public page at /w/your-slug, and the email provider is pluggable: console for testing, SMTP or Resend for production. Your brand, your domain, your list.",
  ],
];

export function FAQSection() {
  return (
    <section id="faq" className="border-b border-line">
      <div className="mx-auto grid max-w-[1240px] gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[0.7fr_1.3fr] lg:py-24">
        <SectionHeading eyebrow="Questions" title={<>The honest<br />answers.</>} />
        <div className="divide-y divide-line border-t border-line">
          {FAQS.map(([q, a], i) => (
            <details key={i} className="group py-5">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-[14px] font-medium">
                {q}
                <Plus className="mt-0.5 h-4 w-4 shrink-0 text-mute transition-transform group-open:rotate-45" />
              </summary>
              <p className="mt-3 max-w-2xl text-[13px] leading-relaxed text-mute">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FinalCTA({ project }: { project: PublicProject }) {
  return (
    <section className="relative overflow-hidden bg-ink text-paper">
      <div className="pointer-events-none absolute inset-0 grid-bg-dark opacity-50" />
      <div className="pointer-events-none absolute -left-40 top-1/2 h-[520px] w-[520px] -translate-y-1/2 rounded-full border border-white/[0.06]" />
      <div className="relative mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <Eyebrow className="text-paper/40" dot>
              Start before launch
            </Eyebrow>
            <h2 className="display mt-4 text-[clamp(2.4rem,5vw,4.4rem)]">
              Make waiting
              <br />
              <span className="serif-accent text-lime">worth it.</span>
            </h2>
            <p className="mt-5 max-w-md text-[14px] leading-relaxed text-paper/50">
              Launch with a list that already knows how to grow. Set up your loop in a few
              minutes — your first cohort can open today.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/register"
                className="btn-lime inline-flex items-center gap-2 rounded-xl px-5 py-3 text-[13px] font-semibold"
              >
                Create your waitlist <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-5 py-3 text-[13px] text-paper/70 transition-colors hover:bg-white/5 hover:text-paper"
              >
                Log in
              </Link>
            </div>
            {project.launch_at && (
              <div className="mt-10">
                <Eyebrow className="mb-3 text-paper/30">this waitlist opens in</Eyebrow>
                <Countdown date={project.launch_at} />
              </div>
            )}
          </div>
          <div className="relative">
            <div className="rounded-2xl border border-white/12 bg-white/[0.03] p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-lime" />
                  <span className="text-[12.5px] font-medium">Your first loop</span>
                </div>
                <Pill tone="lime">free during beta</Pill>
              </div>
              <div className="mt-6 space-y-2">
                {[
                  "Public waitlist page with live position",
                  "Referral jumps + unique share links",
                  "Cohort waves with invite tracking",
                  "Milestone drops and an editable email engine",
                  "Funnel, K-factor and stall analytics",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2.5 text-[12.5px] text-paper/65">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-lime/15 text-lime">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                    {item}
                  </div>
                ))}
              </div>
              <div className="mt-6 grid grid-cols-3 gap-2 border-t border-white/10 pt-5">
                {[
                  ["01", "create"],
                  ["02", "share"],
                  ["03", "watch it compound"],
                ].map(([n, label]) => (
                  <div key={n}>
                    <div className="mono text-[10px] text-lime">{n}</div>
                    <div className="mt-1 text-[10.5px] text-paper/45">{label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="bg-ink pb-8 pt-14 text-paper">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-10 border-b border-white/10 pb-10 md:flex-row">
          <div>
            <Logo inverted />
            <p className="mt-4 max-w-xs text-[12px] leading-relaxed text-paper/40">
              A private growth loop for early-access products. Built for the quiet before launch.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            <div>
              <div className="eyebrow text-[9px] text-paper/30">Product</div>
              <div className="mt-3 space-y-2 text-[12px] text-paper/55">
                <a href="#how" className="block hover:text-paper">How it works</a>
                <a href="#analytics" className="block hover:text-paper">Analytics</a>
                <a href="#dogfood" className="block hover:text-paper">Live example</a>
              </div>
            </div>
            <div>
              <div className="eyebrow text-[9px] text-paper/30">Start</div>
              <div className="mt-3 space-y-2 text-[12px] text-paper/55">
                <Link href="/register" className="block hover:text-paper">Create a waitlist</Link>
                <Link href="/login" className="block hover:text-paper">Log in</Link>
                <Link href="/w/waitloop" className="block hover:text-paper">Join ours</Link>
              </div>
            </div>
            <div>
              <div className="eyebrow text-[9px] text-paper/30">Built on</div>
              <div className="mt-3 space-y-2 text-[12px] text-paper/55">
                <span className="block">FastAPI</span>
                <span className="block">Next.js</span>
                <span className="block">Cloudflare + AWS</span>
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-col items-start justify-between gap-3 pt-6 text-[10.5px] text-paper/30 sm:flex-row sm:items-center">
          <span className="mono">© 2026 waitloop · lengrowth</span>
          <span className="mono flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-lime" />
            all systems in the loop
          </span>
        </div>
      </div>
    </footer>
  );
}
