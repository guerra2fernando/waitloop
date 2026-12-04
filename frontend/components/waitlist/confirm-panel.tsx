"use client";

import { Check, Loader2, X } from "lucide-react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CopyButton } from "@/components/copy-button";
import { ShareRow } from "@/components/waitlist/join-form";
import { formatNumber } from "@/lib/format";
import { clientApi } from "@/lib/api";
import type { SubscriberStatus } from "@/lib/types";

type ConfirmResponse = {
  ok: boolean;
  already: boolean;
  project_slug: string;
  status: SubscriberStatus;
};

export function ConfirmPanel({ token }: { token: string }) {
  const [data, setData] = useState<ConfirmResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    clientApi<ConfirmResponse>(`/api/public/confirm/${token}`, { method: "POST" })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "This link is not valid.");
      });
    return () => {
      active = false;
    };
  }, [token]);

  if (!data && !error) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-5 w-5 animate-spin text-mute" />
        <span className="eyebrow text-mute">confirming your spot</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-md px-5 py-20 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-ember/30 bg-ember/10 text-ember">
          <X className="h-5 w-5" />
        </div>
        <h1 className="display mt-6 text-[32px]">This link is not valid.</h1>
        <p className="mt-3 text-[13px] text-mute">{error}</p>
        <Link
          href="/"
          className="btn-lime mt-6 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[12.5px] font-semibold"
        >
          Back to Waitloop
        </Link>
      </div>
    );
  }

  const status = data!.status;
  return (
    <div className="mx-auto max-w-xl px-5 py-14 sm:py-20">
      <div className="text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-lime text-ink">
          <Check className="h-5 w-5" />
        </div>
        <div className="eyebrow mt-5 text-mute">email confirmed</div>
        <h1 className="display mt-3 text-[clamp(2.2rem,4vw,3.2rem)]">
          You&apos;re in the loop.
        </h1>
        <p className="mt-3 text-[13.5px] text-mute">
          {data!.already
            ? "Your spot was already confirmed. Here is where you stand."
            : "Your place is locked. Now the interesting part: moving up."}
        </p>
      </div>

      <div className="mt-8 rounded-2xl border border-line bg-card p-5">
        <div className="flex items-end justify-between">
          <div>
            <div className="eyebrow text-mute">your position</div>
            <div className="display mt-1 text-[44px]">
              {status.position ? `#${formatNumber(status.position)}` : "—"}
            </div>
          </div>
          <div className="text-right">
            <div className="mono text-[13px]">{formatNumber(status.queue_size)}</div>
            <div className="eyebrow text-[8px] text-mute">in line</div>
          </div>
        </div>

        <div className="mt-5 border-t border-line pt-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="eyebrow text-[8px] text-mute">your referral link</span>
            <CopyButton value={status.referral_link} />
          </div>
          <div className="truncate rounded-lg border border-line bg-paper px-3 py-2 font-mono text-[11px] text-mute">
            {status.referral_link}
          </div>
          <div className="mt-2">
            <ShareRow url={status.referral_link} name={status.ref_code} />
          </div>
        </div>

        {status.invites_open && status.invite_url && (
          <Link
            href={status.invite_url}
            className="mt-5 flex items-center justify-between rounded-xl bg-ember px-4 py-3 text-paper"
          >
            <span className="text-[12.5px] font-semibold">Your invite is ready — claim your seat</span>
            <span>→</span>
          </Link>
        )}
      </div>

      <div className="mt-5 text-center">
        <Link
          href={`/w/${data!.project_slug}?code=${status.ref_code}`}
          className="text-[12px] text-mute underline-offset-4 hover:text-ink hover:underline"
        >
          Open your live position →
        </Link>
      </div>
    </div>
  );
}
