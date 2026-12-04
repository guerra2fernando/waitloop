"use client";

import { ArrowRight, Check, Loader2, Ticket } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { ShareRow } from "@/components/waitlist/join-form";
import { clientApi } from "@/lib/api";
import type { ClaimResult, Invite } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ClaimPanel({ invite }: { invite: Invite }) {
  const [claim, setClaim] = useState<ClaimResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const already = invite.state === "claimed";

  async function onClaim() {
    setLoading(true);
    setError(null);
    try {
      const res = await clientApi<ClaimResult>(`/api/public/invite/${invite.token}/claim`, {
        method: "POST",
      });
      setClaim(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not claim this seat.");
    } finally {
      setLoading(false);
    }
  }

  const done = claim || already;

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-ink text-paper">
      <div className="pointer-events-none absolute inset-0 grid-bg-dark opacity-50" />
      <div className="pointer-events-none absolute -right-40 -top-40 h-[600px] w-[600px] rounded-full border border-white/[0.08]" />
      <div className="pointer-events-none absolute -right-10 -top-10 h-[360px] w-[360px] rounded-full border border-lime/25" />

      <div className="relative mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 py-6 sm:px-8">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-[15px] font-semibold tracking-[-0.03em]">
            waitloop<span className="text-lime">.</span>
          </Link>
          <span className="eyebrow text-[9px] text-paper/35">private invite</span>
        </div>

        <div className="flex flex-1 flex-col justify-center py-10">
        <div className="overflow-hidden rounded-3xl border border-white/15 bg-paper text-ink shadow-2xl">
          <div className="h-1.5" style={{ background: invite.accent || "#C8FF4D" }} />
          <div className="p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <div className="eyebrow flex items-center gap-2 text-mute">
                <Ticket className="h-3.5 w-3.5" /> {invite.project_name}
              </div>
              <span className="mono text-[10px] text-mute">wave {String(invite.wave).padStart(2, "0")}</span>
            </div>

            <h1 className="display mt-5 text-[clamp(2rem,4.5vw,3rem)]">
              {done ? (
                <>You&apos;re in.</>
              ) : (
                <>
                  Your seat is <span className="serif-accent">reserved.</span>
                </>
              )}
            </h1>
            <p className="mt-3 text-[13.5px] leading-relaxed text-mute">
              {done
                ? `Welcome to ${invite.cohort_name}. Your access is now active.`
                : `${invite.subscriber_name}, you made it into ${invite.cohort_name}. ${invite.note || "This wave is deliberately small — claim your seat before it closes."}`}
            </p>

            <div className="mt-6 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-line bg-line">
              {[
                ["seat", String(invite.seat).padStart(3, "0")],
                ["of", String(invite.seats)],
                ["wave", String(invite.wave).padStart(2, "0")],
              ].map(([label, value]) => (
                <div key={label} className="bg-card px-4 py-4 text-center">
                  <div className="mono text-[22px]">{value}</div>
                  <div className="eyebrow mt-1 text-[8px] text-mute">{label}</div>
                </div>
              ))}
            </div>

            {!done && (
              <button
                onClick={onClaim}
                disabled={loading}
                className="btn-lime mt-6 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-[13.5px] font-semibold"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Claim my seat <ArrowRight className="h-4 w-4" /></>}
              </button>
            )}

            {done && claim && (
              <div className="mt-6">
                <div className="flex items-center gap-2 rounded-xl border border-lime-deep/30 bg-lime/25 px-4 py-3">
                  <Check className="h-4 w-4" />
                  <span className="text-[12.5px] font-medium">{claim.message}</span>
                </div>
                <div className="mt-5">
                  <div className="eyebrow mb-2 text-[8px] text-mute">your referral link still compounds</div>
                  <div className="truncate rounded-lg border border-line bg-paper px-3 py-2 font-mono text-[11px] text-mute">
                    {claim.referral_link}
                  </div>
                  <div className="mt-2">
                    <ShareRow url={claim.referral_link} name={invite.project_name} />
                  </div>
                </div>
                <ul className="mt-5 space-y-2">
                  {claim.next_steps.map((step) => (
                    <li key={step} className="flex items-start gap-2 text-[12px] text-mute">
                      <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-ember" />
                      {step}
                    </li>
                  ))}
                </ul>
                <Link
                  href={`/w/${claim.project_slug}`}
                  className="mt-6 inline-flex items-center gap-1.5 text-[12px] font-medium underline-offset-4 hover:underline"
                >
                  Open the waitlist page <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            {already && !claim && (
              <div className={cn("mt-6 rounded-xl border border-line bg-paper px-4 py-3 text-[12px] text-mute")}>
                This seat has already been claimed. Check your inbox for onboarding details.
              </div>
            )}

            {error && <p className="mt-3 text-[12px] text-ember">{error}</p>}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between text-[10.5px] text-paper/30">
          <span className="mono">issued by {invite.project_name}</span>
          <span className="mono">one seat · one person</span>
        </div>
        </div>
      </div>
    </div>
  );
}
