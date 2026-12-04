"use client";

import {
  Check,
  ChevronRight,
  CircleDot,
  Layers,
  Loader2,
  MoreHorizontal,
  Plus,
  Send,
  Trash2,
  Unlock,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Pill } from "@/components/ui-bits";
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { clientApi } from "@/lib/api";
import { formatDateShort, formatNumber, formatPercent, initials, titleCase } from "@/lib/format";
import type { Cohort, CohortDetail } from "@/lib/types";
import { cn } from "@/lib/utils";

export function CohortsView({ slug }: { slug: string }) {
  const router = useRouter();
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [detail, setDetail] = useState<CohortDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await clientApi<Cohort[]>(`/api/projects/${slug}/cohorts`);
      setCohorts(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load cohorts.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  async function act(cohort: Cohort, action: string, label: string) {
    setBusy(cohort.id);
    try {
      const res = await clientApi<Record<string, unknown>>(
        `/api/projects/${slug}/cohorts/${cohort.id}/${action}`,
        { method: "POST" },
      );
      if (action === "send") {
        toast.success(`${res.sent ?? 0} invites sent · ${res.skipped ?? 0} skipped`);
      } else if (action === "fill") {
        toast.success(`${res.filled ?? 0} of ${res.seats ?? cohort.seats} seats filled`);
      } else if (action === "release") {
        toast.success(`${res.released ?? 0} unclaimed seats released`);
      } else {
        toast.success(label);
      }
      await load();
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusy(null);
    }
  }

  async function remove(cohort: Cohort) {
    if (!confirm(`Delete ${cohort.name}? Invite links will stop working.`)) return;
    setBusy(cohort.id);
    try {
      await clientApi(`/api/projects/${slug}/cohorts/${cohort.id}`, { method: "DELETE" });
      toast.success("Wave deleted.");
      await load();
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete.");
    } finally {
      setBusy(null);
    }
  }

  async function openDetail(cohort: Cohort) {
    setDetailLoading(true);
    try {
      const res = await clientApi<CohortDetail>(
        `/api/projects/${slug}/cohorts/${cohort.id}`,
      );
      setDetail(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load members.");
    } finally {
      setDetailLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow text-mute">cohorts</div>
          <h2 className="display mt-2 text-[30px]">Invite waves, on purpose.</h2>
          <p className="mt-1 max-w-lg text-[12px] text-mute">
            Fixed seats. Referral rank decides who gets in. Waitloop fills, sends, tracks claims
            and releases unclaimed seats back into the queue.
          </p>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="btn-lime inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-[12px] font-semibold"
        >
          <Plus className="h-4 w-4" /> Create wave
        </button>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-[260px] animate-pulse rounded-2xl border border-line bg-card" />
          ))}
        </div>
      ) : cohorts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-card/50 px-6 py-14 text-center">
          <Layers className="mx-auto h-6 w-6 text-mute" />
          <h3 className="mt-4 text-[15px] font-semibold">No waves yet</h3>
          <p className="mx-auto mt-1 max-w-sm text-[12px] text-mute">
            Start with a small founding cohort. Fill it by referral rank, send the invites, and
            open it when you're ready.
          </p>
          <button
            onClick={() => setCreateOpen(true)}
            className="btn-lime mt-5 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[12px] font-semibold"
          >
            <Plus className="h-4 w-4" /> Create the first wave
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {cohorts.map((cohort) => {
            const fillPct = cohort.seats ? (cohort.filled / cohort.seats) * 100 : 0;
            const claimPct = cohort.filled ? (cohort.claimed / cohort.filled) * 100 : 0;
            return (
              <div
                key={cohort.id}
                className="card-lift overflow-hidden rounded-2xl border border-line bg-card"
              >
                <div className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="mono text-[10px] text-mute">
                        WAVE {String(cohort.wave).padStart(2, "0")}
                      </span>
                      <Pill
                        tone={
                          cohort.status === "open"
                            ? "lime"
                            : cohort.status === "closed"
                              ? "dark"
                              : "muted"
                        }
                      >
                        {cohort.status === "open" && (
                          <span className="h-1 w-1 rounded-full bg-lime-deep animate-pulse-soft" />
                        )}
                        {cohort.status}
                      </Pill>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger className="rounded-md p-1 text-mute hover:bg-muted">
                        <MoreHorizontal className="h-4 w-4" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-[190px]">
                        <DropdownMenuItem onClick={() => openDetail(cohort)} className="text-[11.5px]">
                          View members
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => act(cohort, "release", "Seats released")}
                          className="text-[11.5px]"
                        >
                          Release unclaimed seats
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => remove(cohort)}
                          className="text-[11.5px] text-ember"
                        >
                          <Trash2 className="mr-1.5 h-3 w-3" /> Delete wave
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <h3 className="mt-3 text-[16px] font-semibold tracking-[-0.02em]">
                    {cohort.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 min-h-[32px] text-[11.5px] leading-relaxed text-mute">
                    {cohort.note || "No note. Add one to set the tone for this wave."}
                  </p>

                  <div className="mt-4 flex items-end justify-between">
                    <div>
                      <div className="display text-[28px]">
                        {cohort.claimed}
                        <span className="text-[16px] text-mute"> / {cohort.seats}</span>
                      </div>
                      <div className="eyebrow mt-1 text-[7.5px] text-mute">claimed / seats</div>
                    </div>
                    <div className="text-right">
                      <div className="mono text-[12px]">{formatPercent(cohort.filled ? cohort.claimed / cohort.filled : 0)}</div>
                      <div className="eyebrow text-[7.5px] text-mute">claim rate</div>
                    </div>
                  </div>

                  <div className="mt-3 space-y-1.5">
                    <div className="h-2 overflow-hidden rounded-full bg-ink/10">
                      <div
                        className="h-full rounded-full bg-ink"
                        style={{ width: `${Math.max(1, fillPct)}%` }}
                      />
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-ink/10">
                      <div
                        className="h-full rounded-full bg-lime-deep"
                        style={{ width: `${Math.max(1, claimPct)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[9px] text-mute">
                      <span>{cohort.filled} seats filled</span>
                      <span>{cohort.claimed} claimed</span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-3 text-[10px] text-mute">
                    <span className="inline-flex items-center gap-1">
                      <CircleDot className="h-3 w-3" />
                      {cohort.opens_at ? formatDateShort(cohort.opens_at) : "not scheduled"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3 w-3" /> {cohort.filled} invited
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 border-t border-line bg-paper px-4 py-3">
                  {busy === cohort.id ? (
                    <span className="flex items-center gap-1.5 text-[11px] text-mute">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> working…
                    </span>
                  ) : (
                    <>
                      {cohort.filled < cohort.seats && (
                        <ActionButton onClick={() => act(cohort, "fill", "Seats filled")}>
                          <Plus className="h-3 w-3" /> Fill seats
                        </ActionButton>
                      )}
                      {cohort.filled > 0 && (
                        <ActionButton onClick={() => act(cohort, "send", "Invites sent")}>
                          <Send className="h-3 w-3" /> Send invites
                        </ActionButton>
                      )}
                      {cohort.status !== "open" ? (
                        <ActionButton
                          primary
                          onClick={() => act(cohort, "open", "Wave opened")}
                        >
                          <Unlock className="h-3 w-3" /> Open wave
                        </ActionButton>
                      ) : (
                        <ActionButton onClick={() => act(cohort, "close", "Wave closed")}>
                          <Check className="h-3 w-3" /> Close wave
                        </ActionButton>
                      )}
                      <button
                        onClick={() => openDetail(cohort)}
                        className="ml-auto inline-flex items-center gap-1 text-[10.5px] text-mute hover:text-ink"
                      >
                        Members <ChevronRight className="h-3 w-3" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <CreateCohortDialog
        slug={slug}
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={load}
        nextWave={(cohorts.at(-1)?.wave ?? 0) + 1}
      />

      <Sheet open={Boolean(detail)} onOpenChange={(o) => !o && setDetail(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-[520px]">
          <SheetHeader>
            <SheetTitle className="text-[18px]">
              {detail?.name ?? "Wave members"}
            </SheetTitle>
          </SheetHeader>
          {detailLoading ? (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="h-4 w-4 animate-spin text-mute" />
            </div>
          ) : (
            <div className="mt-4">
              <div className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-line bg-line">
                {[
                  ["seats", String(detail?.seats ?? 0)],
                  ["filled", String(detail?.filled ?? 0)],
                  ["claimed", String(detail?.claimed ?? 0)],
                ].map(([label, value]) => (
                  <div key={label} className="bg-card px-3 py-3 text-center">
                    <div className="mono text-[16px]">{value}</div>
                    <div className="eyebrow mt-1 text-[7px] text-mute">{label}</div>
                  </div>
                ))}
              </div>
              <div className="mt-4 divide-y divide-line">
                {detail?.members.map((member) => (
                  <div key={member.id} className="flex items-center gap-3 py-2.5">
                    <span className="mono w-7 text-[9px] text-mute">
                      {String(member.seat).padStart(3, "0")}
                    </span>
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink text-[8px] font-semibold text-paper">
                      {initials(member.subscriber?.name ?? "", member.subscriber?.email ?? "")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[11.5px] font-medium">
                        {member.subscriber?.name || member.subscriber?.email}
                      </div>
                      <div className="truncate text-[9.5px] text-mute">
                        {member.subscriber?.email}
                      </div>
                    </div>
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[8.5px]",
                        member.state === "claimed"
                          ? "border-lime-deep/40 bg-lime/40"
                          : member.state === "revoked"
                            ? "border-line text-mute line-through"
                            : "border-line text-mute",
                      )}
                    >
                      {titleCase(member.state)}
                    </span>
                  </div>
                ))}
                {detail?.members.length === 0 && (
                  <p className="py-8 text-center text-[11.5px] text-mute">
                    No members yet. Fill the wave to reserve seats.
                  </p>
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function ActionButton({
  children,
  onClick,
  primary,
}: {
  children: React.ReactNode;
  onClick: () => void;
  primary?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10.5px] font-medium transition-colors",
        primary
          ? "border-ink bg-ink text-paper hover:bg-ink-2"
          : "border-line bg-card text-mute hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

function CreateCohortDialog({
  slug,
  open,
  onOpenChange,
  onCreated,
  nextWave,
}: {
  slug: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
  nextWave: number;
}) {
  const [name, setName] = useState("");
  const [seats, setSeats] = useState("100");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await clientApi(`/api/projects/${slug}/cohorts`, {
        method: "POST",
        body: JSON.stringify({
          name,
          seats: Number(seats) || 100,
          note,
          wave: nextWave,
        }),
      });
      toast.success("Wave created. Fill it with the top of the queue.");
      onOpenChange(false);
      setName("");
      setNote("");
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the wave.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="text-[19px]">Create invite wave</DialogTitle>
          <DialogDescription className="text-[12px]">
            Wave {nextWave}. Keep it deliberately small — scarcity is the reward.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <label className="block">
            <span className="eyebrow mb-1.5 block text-[8px] text-mute">name</span>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Founding 100"
              className="h-10 w-full rounded-xl border border-line bg-card px-3 text-[13px] outline-none focus:border-ink"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="eyebrow mb-1.5 block text-[8px] text-mute">seats</span>
              <input
                type="number"
                min="1"
                value={seats}
                onChange={(e) => setSeats(e.target.value)}
                className="h-10 w-full rounded-xl border border-line bg-card px-3 text-[13px] outline-none focus:border-ink"
              />
            </label>
            <label className="block">
              <span className="eyebrow mb-1.5 block text-[8px] text-mute">wave</span>
              <input
                disabled
                value={nextWave}
                className="h-10 w-full rounded-xl border border-line bg-paper px-3 text-[13px] text-mute"
              />
            </label>
          </div>
          <label className="block">
            <span className="eyebrow mb-1.5 block text-[8px] text-mute">note for invitees</span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              placeholder="The first hundred get lifetime pricing and a direct line to the build."
              className="w-full rounded-xl border border-line bg-card px-3 py-2 text-[12.5px] outline-none focus:border-ink"
            />
          </label>
          {error && <p className="text-[12px] text-ember">{error}</p>}
          <DialogFooter>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-xl border border-line px-4 py-2 text-[12px] text-mute"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn-lime inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[12px] font-semibold"
            >
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Create wave"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
