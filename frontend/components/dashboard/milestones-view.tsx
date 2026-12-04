"use client";

import { Loader2, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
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
import { clientApi } from "@/lib/api";
import type { Milestone } from "@/lib/types";
import { cn } from "@/lib/utils";

const EMPTY = { emoji: "✦", threshold: 5, title: "", description: "", reward: "" };

export function MilestonesView({ slug }: { slug: string }) {
  const router = useRouter();
  const [items, setItems] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Milestone | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ ...EMPTY });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await clientApi<Milestone[]>(`/api/projects/${slug}/milestones`));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load milestones.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  function openCreate() {
    setForm({ ...EMPTY, threshold: (items.at(-1)?.threshold ?? 0) + 5 });
    setError(null);
    setCreating(true);
  }

  function openEdit(m: Milestone) {
    setForm({
      emoji: m.emoji,
      threshold: m.threshold,
      title: m.title,
      description: m.description,
      reward: m.reward,
    });
    setError(null);
    setEditing(m);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        await clientApi(`/api/projects/${slug}/milestones/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify(form),
        });
        toast.success("Milestone updated.");
      } else {
        await clientApi(`/api/projects/${slug}/milestones`, {
          method: "POST",
          body: JSON.stringify(form),
        });
        toast.success("Milestone added to the ladder.");
      }
      setEditing(null);
      setCreating(false);
      await load();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the milestone.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(m: Milestone) {
    if (!confirm(`Remove "${m.title}" from the ladder?`)) return;
    try {
      await clientApi(`/api/projects/${slug}/milestones/${m.id}`, { method: "DELETE" });
      toast.success("Milestone removed.");
      await load();
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove.");
    }
  }

  const maxThreshold = Math.max(1, ...items.map((m) => m.threshold));
  const dialogOpen = creating || Boolean(editing);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow text-mute">milestones</div>
          <h2 className="display mt-2 text-[30px]">Reasons to share again.</h2>
          <p className="mt-1 max-w-lg text-[12px] text-mute">
            Every confirmed referral moves the subscriber along the ladder. Crossing a threshold
            unlocks the reward, sends the drop email, and gives them a reason to share again.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="btn-lime inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-[12px] font-semibold"
        >
          <Plus className="h-4 w-4" /> Add milestone
        </button>
      </div>

      <div className="rounded-2xl border border-line bg-card p-5">
        <div className="flex items-center justify-between">
          <div className="eyebrow text-mute">the ladder</div>
          <span className="mono text-[9px] text-mute">{items.length} drops</span>
        </div>
        <div className="relative mt-8">
          <div className="absolute left-0 right-0 top-3 h-px bg-line" />
          <div className="relative grid gap-6 sm:grid-cols-4">
            {items.map((m, i) => (
              <div key={m.id} className="relative">
                <div
                  className={cn(
                    "relative z-10 flex h-6 w-6 items-center justify-center rounded-full border-2 border-card",
                    i === 0 ? "bg-ember text-paper" : "bg-ink text-lime",
                  )}
                >
                  <span className="text-[10px]">{m.emoji}</span>
                </div>
                <div className="mt-3">
                  <div className="mono text-[10px] text-mute">{m.threshold} invites</div>
                  <div className="mt-0.5 text-[12px] font-medium">{m.title}</div>
                </div>
                <div
                  className="absolute left-6 right-0 top-3 h-px bg-ink/20"
                  style={{ display: i === items.length - 1 ? "none" : "block" }}
                />
              </div>
            ))}
            {items.length === 0 && (
              <p className="text-[12px] text-mute">No milestones yet. Add the first drop.</p>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl border border-line bg-card" />
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((m) => (
            <div
              key={m.id}
              className="group flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-card px-4 py-3.5"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-[16px] text-lime">
                {m.emoji}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-[13px] font-semibold">{m.title}</span>
                  <span className="mono text-[9.5px] text-mute">{m.threshold} invites</span>
                </div>
                <div className="mt-0.5 truncate text-[11.5px] text-mute">
                  {m.description || "No description"}
                </div>
              </div>
              <div className="hidden max-w-[180px] text-right sm:block">
                <div className="eyebrow text-[7.5px] text-mute">reward</div>
                <div className="truncate text-[11px]">{m.reward || "—"}</div>
              </div>
              <div className="ml-auto flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                <button
                  onClick={() => openEdit(m)}
                  className="rounded-md p-1.5 text-mute hover:bg-muted hover:text-ink"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => remove(m)}
                  className="rounded-md p-1.5 text-mute hover:bg-ember/10 hover:text-ember"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-xl border border-lime-deep/25 bg-lime/15 px-4 py-3">
        <div className="flex items-center gap-2 text-[11.5px] font-medium">
          <Sparkles className="h-3.5 w-3.5" /> The unlock is automatic.
        </div>
        <p className="mt-1 text-[11px] text-mute">
          When a referral confirms, Waitloop recalculates the referrer's count, unlocks every
          threshold crossed, and sends the milestone email once.
        </p>
      </div>

      <Dialog open={dialogOpen} onOpenChange={(o) => { if (!o) { setCreating(false); setEditing(null); } }}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="text-[19px]">
              {editing ? "Edit milestone" : "Add milestone"}
            </DialogTitle>
            <DialogDescription className="text-[12px]">
              A threshold, a reward, and the words that make it feel earned.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-3">
            <div className="grid grid-cols-[80px_1fr] gap-3">
              <label className="block">
                <span className="eyebrow mb-1.5 block text-[8px] text-mute">glyph</span>
                <input
                  value={form.emoji}
                  maxLength={2}
                  onChange={(e) => setForm({ ...form, emoji: e.target.value })}
                  className="h-10 w-full rounded-xl border border-line bg-card px-3 text-center text-[16px] outline-none focus:border-ink"
                />
              </label>
              <label className="block">
                <span className="eyebrow mb-1.5 block text-[8px] text-mute">threshold (invites)</span>
                <input
                  type="number"
                  min="1"
                  required
                  value={form.threshold}
                  onChange={(e) => setForm({ ...form, threshold: Number(e.target.value) })}
                  className="h-10 w-full rounded-xl border border-line bg-card px-3 text-[13px] outline-none focus:border-ink"
                />
              </label>
            </div>
            <label className="block">
              <span className="eyebrow mb-1.5 block text-[8px] text-mute">title</span>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Founding member"
                className="h-10 w-full rounded-xl border border-line bg-card px-3 text-[13px] outline-none focus:border-ink"
              />
            </label>
            <label className="block">
              <span className="eyebrow mb-1.5 block text-[8px] text-mute">description</span>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={2}
                placeholder="A permanent founding badge on your profile."
                className="w-full rounded-xl border border-line bg-card px-3 py-2 text-[12.5px] outline-none focus:border-ink"
              />
            </label>
            <label className="block">
              <span className="eyebrow mb-1.5 block text-[8px] text-mute">reward</span>
              <input
                value={form.reward}
                onChange={(e) => setForm({ ...form, reward: e.target.value })}
                placeholder="Founding badge + 40% lifetime discount"
                className="h-10 w-full rounded-xl border border-line bg-card px-3 text-[13px] outline-none focus:border-ink"
              />
            </label>
            {error && <p className="text-[12px] text-ember">{error}</p>}
            <DialogFooter>
              <button
                type="button"
                onClick={() => { setCreating(false); setEditing(null); }}
                className="rounded-xl border border-line px-4 py-2 text-[12px] text-mute"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-lime inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[12px] font-semibold"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : editing ? "Save changes" : "Add milestone"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
