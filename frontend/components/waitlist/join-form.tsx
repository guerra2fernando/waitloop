"use client";

import { ArrowRight, Check, Loader2, Mail, Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CopyButton } from "@/components/copy-button";
import { useWaitlist } from "@/lib/use-waitlist";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";

export function ShareRow({ url, name }: { url: string; name: string }) {
  const text = `I just joined the ${name} waitlist. Every friend moves you up the queue — come climb with me:`;
  const links = [
    {
      label: "X",
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
    },
    {
      label: "LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    },
    {
      label: "WhatsApp",
      href: `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`,
    },
  ];
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <CopyButton value={url} label="Copy link" />
      {links.map((l) => (
        <a
          key={l.label}
          href={l.href}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-2.5 py-1.5 text-[11px] font-medium transition-colors hover:bg-muted"
        >
          {l.label}
        </a>
      ))}
    </div>
  );
}

export function JoinForm({
  slug,
  projectName,
  accent,
  variant = "light",
  source = "landing",
  showName = false,
  successMessage,
  compact = false,
}: {
  slug: string;
  projectName: string;
  accent: string;
  variant?: "light" | "dark";
  source?: string;
  showName?: boolean;
  successMessage?: string;
  compact?: boolean;
}) {
  const { result, status, loading, error, join, refresh, checking } = useWaitlist(slug);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const dark = variant === "dark";

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    await join({ email: email.trim(), name: name.trim(), source });
  }

  async function checkConfirmed() {
    setRefreshing(true);
    const next = await refresh();
    setRefreshing(false);
    if (next && next.status === "pending") {
      toast("Not confirmed yet — check your inbox (and spam).");
    } else if (next) {
      toast.success("You're confirmed. Welcome to the loop.");
    }
  }

  if (checking) {
    return (
      <div className={cn("flex h-12 items-center gap-2 text-[12px]", dark ? "text-paper/50" : "text-mute")}>
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking your spot…
      </div>
    );
  }

  if (result?.needs_confirm && status?.status === "pending") {
    return (
      <div
        className={cn(
          "rounded-2xl border p-5",
          dark ? "border-white/12 bg-white/[0.04]" : "border-line bg-card",
        )}
      >
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
              dark ? "bg-lime text-ink" : "bg-lime text-ink",
            )}
          >
            <Mail className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className={cn("text-[14px] font-semibold", dark && "text-paper")}>
              One click to lock your spot
            </div>
            <p className={cn("mt-1 text-[12.5px] leading-relaxed", dark ? "text-paper/60" : "text-mute")}>
              We sent a confirmation to <span className="font-medium">{email}</span>. Confirm it,
              then come back here — your referral link is waiting.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={checkConfirmed}
                disabled={refreshing}
                className="btn-lime inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12px] font-semibold"
              >
                {refreshing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                I&apos;ve confirmed
              </button>
              <span className={cn("text-[11px]", dark ? "text-paper/40" : "text-mute")}>
                Nothing yet? Check spam.
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (result && !result.needs_confirm) {
    return (
      <div
        className={cn(
          "rounded-2xl border p-5",
          dark ? "border-lime/25 bg-lime/[0.07]" : "border-lime-deep/30 bg-lime/20",
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className={cn("eyebrow", dark ? "text-lime" : "text-ink/60")}>
              You&apos;re in the loop
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className={cn("display text-[38px]", dark ? "text-paper" : "text-ink")}>
                {result.position ? `#${formatNumber(result.position)}` : "In"}
              </span>
              {result.position && (
                <span className={cn("text-[12px]", dark ? "text-paper/50" : "text-mute")}>
                  in line
                </span>
              )}
            </div>
            <p className={cn("mt-1 max-w-sm text-[12.5px]", dark ? "text-paper/60" : "text-mute")}>
              {successMessage || "Share your link. Every friend moves you up the queue."}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-2.5 py-1 text-[10px] font-medium text-paper">
            <Share2 className="h-3 w-3" /> {result.ref_code}
          </span>
        </div>
        <div className="mt-4">
          <div
            className={cn(
              "mb-2 truncate rounded-lg border px-3 py-2 font-mono text-[11px]",
              dark ? "border-white/10 bg-black/20 text-paper/70" : "border-line bg-paper text-ink/70",
            )}
          >
            {result.referral_link}
          </div>
          <ShareRow url={result.referral_link} name={projectName} />
        </div>
        {status && status.invites_open && status.invite_url && (
          <a
            href={status.invite_url}
            className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-ember underline-offset-4 hover:underline"
          >
            Your invite is open — claim your seat <ArrowRight className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    );
  }

  return (
    <div className="w-full">
      <form onSubmit={onSubmit} className="w-full">
        <div className={cn("flex flex-col gap-2", !compact && "sm:flex-row")}>
          {showName && (
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="First name"
              autoComplete="given-name"
              className={cn(
                "h-12 w-full rounded-xl border px-4 text-[14px] outline-none transition-colors sm:w-[160px]",
                dark
                  ? "border-white/15 bg-white/[0.05] text-paper placeholder:text-paper/35 focus:border-lime"
                  : "border-line bg-card text-ink placeholder:text-mute/70 focus:border-ink",
              )}
            />
          )}
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            autoComplete="email"
            className={cn(
              "h-12 w-full flex-1 rounded-xl border px-4 text-[14px] outline-none transition-colors",
              dark
                ? "border-white/15 bg-white/[0.05] text-paper placeholder:text-paper/35 focus:border-lime"
                : "border-line bg-card text-ink placeholder:text-mute/70 focus:border-ink",
            )}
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
      </form>
      {error && (
        <p className={cn("mt-2 text-[12px]", dark ? "text-ember" : "text-ember")}>{error}</p>
      )}
      <p className={cn("mt-2.5 text-[11px]", dark ? "text-paper/40" : "text-mute")}>
        Free to join. One email when your wave opens. Unsubscribe anytime.
      </p>
    </div>
  );
}
