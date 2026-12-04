"use client";

import { Check, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { clientApi } from "@/lib/api";

export function UnsubscribePanel({ code }: { code: string }) {
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function unsubscribe() {
    setLoading(true);
    setError(null);
    try {
      await clientApi(`/api/public/unsubscribe/${code}`, { method: "POST" });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not unsubscribe.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-5 py-24">
      <div className="rounded-2xl border border-line bg-card p-6 text-center">
        {done ? (
          <>
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-lime text-ink">
              <Check className="h-5 w-5" />
            </div>
            <h1 className="display mt-5 text-[28px]">You&apos;re out.</h1>
            <p className="mt-2 text-[12.5px] text-mute">
              You won&apos;t receive any more emails from this waitlist. Changed your mind? You can
              always join again.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex rounded-xl border border-line px-4 py-2.5 text-[12px] text-mute hover:text-ink"
            >
              Back to Waitloop
            </Link>
          </>
        ) : (
          <>
            <h1 className="display text-[28px]">Leave the loop?</h1>
            <p className="mt-2 text-[12.5px] text-mute">
              You&apos;ll stop receiving lifecycle emails and your position will be released. This
              is immediate.
            </p>
            {error && <p className="mt-3 text-[12px] text-ember">{error}</p>}
            <button
              onClick={unsubscribe}
              disabled={loading}
              className="mt-6 inline-flex items-center gap-2 rounded-xl border border-ember/30 bg-ember/10 px-4 py-2.5 text-[12px] font-medium text-ember"
            >
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Unsubscribe me"}
            </button>
            <Link
              href="/"
              className="mt-3 block text-[11.5px] text-mute underline-offset-4 hover:underline"
            >
              Actually, keep me in
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
