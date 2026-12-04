"use client";

import {
  ArrowDownToLine,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MoreHorizontal,
  Search,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState, Pill } from "@/components/ui-bits";
import { clientApi } from "@/lib/api";
import {
  formatDateShort,
  formatMoney,
  formatNumber,
  initials,
  statusTone,
  titleCase,
} from "@/lib/format";
import type { Subscriber, SubscriberPage } from "@/lib/types";
import { cn } from "@/lib/utils";

const FILTERS = [
  ["all", "All"],
  ["pending", "Pending"],
  ["confirmed", "Confirmed"],
  ["invited", "Invited"],
  ["activated", "Activated"],
  ["converted", "Converted"],
  ["unsubscribed", "Unsubscribed"],
] as const;

export function WaitlistView({
  slug,
  counts,
  totalAll,
}: {
  slug: string;
  counts: Record<string, number>;
  totalAll: number;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<string>("all");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<SubscriberPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [revenueTarget, setRevenueTarget] = useState<Subscriber | null>(null);
  const [revenueValue, setRevenueValue] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        page_size: "20",
      });
      if (status !== "all") params.set("status", status);
      if (q.trim()) params.set("q", q.trim());
      const res = await clientApi<SubscriberPage>(
        `/api/projects/${slug}/subscribers?${params.toString()}`,
      );
      setData(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load subscribers.");
    } finally {
      setLoading(false);
    }
  }, [slug, page, status, q]);

  useEffect(() => {
    const timer = setTimeout(load, q ? 250 : 0);
    return () => clearTimeout(timer);
  }, [load, q]);

  async function update(subscriber: Subscriber, payload: Record<string, unknown>) {
    setBusy(subscriber.id);
    try {
      await clientApi(`/api/projects/${slug}/subscribers/${subscriber.id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      toast.success("Subscriber updated.");
      await load();
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusy(null);
    }
  }

  async function saveRevenue() {
    if (!revenueTarget) return;
    const cents = Math.round(Number(revenueValue || 0) * 100);
    await update(revenueTarget, { revenue_cents: cents });
    setRevenueTarget(null);
  }

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / 20));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow text-mute">waitlist</div>
          <h2 className="display mt-2 text-[30px]">
            {formatNumber(totalAll)} people in line.
          </h2>
          <p className="mt-1 text-[12px] text-mute">
            Sorted by join time. Positions are computed live from confirmed referrals.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={`/api/projects/${slug}/subscribers/export`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-2 text-[11.5px] text-mute transition-colors hover:text-ink"
          >
            <ArrowDownToLine className="h-3.5 w-3.5" /> Export CSV
          </a>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="scrollbar-none flex gap-1 overflow-x-auto">
          {FILTERS.map(([key, label]) => {
            const count = key === "all" ? totalAll : counts[key] ?? 0;
            return (
              <button
                key={key}
                onClick={() => {
                  setStatus(key);
                  setPage(1);
                }}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] transition-colors",
                  status === key
                    ? "bg-ink text-paper"
                    : "border border-line bg-card text-mute hover:text-ink",
                )}
              >
                {label}
                <span
                  className={cn(
                    "mono text-[9px]",
                    status === key ? "text-paper/50" : "text-mute/60",
                  )}
                >
                  {formatNumber(count)}
                </span>
              </button>
            );
          })}
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mute" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search email or name"
            className="h-9 w-[220px] rounded-lg border border-line bg-card pl-8 pr-3 text-[12px] outline-none focus:border-ink"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-card">
        <div className="thin-scroll overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line bg-paper/60">
                {["#", "subscriber", "status", "invites", "joined", "source", "revenue", ""].map(
                  (head) => (
                    <th
                      key={head}
                      className="eyebrow whitespace-nowrap px-4 py-2.5 text-[8px] font-normal text-mute"
                    >
                      {head}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {loading && !data ? (
                <tr>
                  <td colSpan={8} className="px-4 py-14 text-center">
                    <Loader2 className="mx-auto h-4 w-4 animate-spin text-mute" />
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <EmptyState
                      title="No subscribers match"
                      description="Try a different filter, or share the public waitlist link to start the queue."
                    />
                  </td>
                </tr>
              ) : (
                items.map((sub) => (
                  <tr key={sub.id} className="group transition-colors hover:bg-paper/50">
                    <td className="mono px-4 py-3 text-[10px] text-mute">
                      {sub.position ? `#${formatNumber(sub.position)}` : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-[9px] font-semibold text-paper">
                          {initials(sub.name, sub.email)}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-[12px] font-medium">
                            {sub.name || sub.email.split("@")[0]}
                          </div>
                          <div className="truncate text-[10px] text-mute">{sub.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full border px-2 py-0.5 text-[9.5px] font-medium",
                          statusTone(sub.status),
                        )}
                      >
                        {titleCase(sub.status)}
                      </span>
                    </td>
                    <td className="mono px-4 py-3 text-[11px]">
                      {sub.referral_count > 0 ? sub.referral_count : "—"}
                    </td>
                    <td className="px-4 py-3 text-[11px] text-mute">
                      {formatDateShort(sub.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-[10.5px] text-mute">{titleCase(sub.source)}</span>
                      {sub.country && (
                        <span className="mono ml-1.5 text-[9px] text-mute/60">{sub.country}</span>
                      )}
                    </td>
                    <td className="mono px-4 py-3 text-[11px]">
                      {sub.revenue_cents ? formatMoney(sub.revenue_cents) : "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {busy === sub.id ? (
                        <Loader2 className="ml-auto h-3.5 w-3.5 animate-spin text-mute" />
                      ) : (
                        <DropdownMenu>
                          <DropdownMenuTrigger className="rounded-md p-1.5 text-mute opacity-0 transition-opacity hover:bg-muted group-hover:opacity-100">
                            <MoreHorizontal className="h-3.5 w-3.5" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-[190px]">
                            <DropdownMenuLabel className="text-[10px] text-mute">
                              Set status
                            </DropdownMenuLabel>
                            {["confirmed", "invited", "activated", "converted"].map((s) => (
                              <DropdownMenuItem
                                key={s}
                                onClick={() => update(sub, { status: s })}
                                className="text-[11.5px]"
                              >
                                {titleCase(s)}
                              </DropdownMenuItem>
                            ))}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => {
                                setRevenueTarget(sub);
                                setRevenueValue(
                                  sub.revenue_cents ? String(sub.revenue_cents / 100) : "",
                                );
                              }}
                              className="text-[11.5px]"
                            >
                              Edit revenue
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => update(sub, { status: "unsubscribed" })}
                              className="text-[11.5px] text-ember"
                            >
                              Unsubscribe
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-line px-4 py-2.5">
          <span className="mono text-[9.5px] text-mute">
            {formatNumber(total)} {status === "all" ? "subscribers" : `${status} subscribers`}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="rounded-md border border-line p-1.5 text-mute disabled:opacity-30"
            >
              <ChevronLeft className="h-3 w-3" />
            </button>
            <span className="mono px-2 text-[9.5px] text-mute">
              {page} / {pages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(pages, p + 1))}
              disabled={page >= pages}
              className="rounded-md border border-line p-1.5 text-mute disabled:opacity-30"
            >
              <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>

      <Dialog open={Boolean(revenueTarget)} onOpenChange={(o) => !o && setRevenueTarget(null)}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-[18px]">Attributed revenue</DialogTitle>
            <DialogDescription className="text-[12px]">
              {revenueTarget?.email} — record the value this subscriber converted at.
            </DialogDescription>
          </DialogHeader>
          <label className="block">
            <span className="eyebrow mb-1.5 block text-[8px] text-mute">amount (USD)</span>
            <input
              type="number"
              min="0"
              step="1"
              value={revenueValue}
              onChange={(e) => setRevenueValue(e.target.value)}
              placeholder="49"
              className="h-10 w-full rounded-xl border border-line bg-card px-3 text-[13px] outline-none focus:border-ink"
            />
          </label>
          <DialogFooter>
            <button
              onClick={() => setRevenueTarget(null)}
              className="rounded-xl border border-line px-4 py-2 text-[12px] text-mute"
            >
              Cancel
            </button>
            <button
              onClick={saveRevenue}
              className="btn-lime rounded-xl px-4 py-2 text-[12px] font-semibold"
            >
              Save revenue
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
