"use client";

import { AlertTriangle, Loader2, Save, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { CopyButton } from "@/components/copy-button";
import { Switch } from "@/components/ui/switch";
import { clientApi } from "@/lib/api";
import type { Project } from "@/lib/types";
import { cn } from "@/lib/utils";

const ACCENTS = ["#C6FF4F", "#FF5B35", "#7DD3FC", "#C4B5FD", "#FDE68A", "#0D0D0F"];

function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60_000).toISOString().slice(0, 16);
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="eyebrow mb-1.5 block text-[8px] text-mute">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[10px] text-mute">{hint}</span>}
    </label>
  );
}

const inputClass =
  "h-10 w-full rounded-xl border border-line bg-card px-3 text-[13px] outline-none focus:border-ink";

export function SettingsView({ project }: { project: Project }) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: project.name,
    tagline: project.tagline,
    description: project.description,
    headline: project.headline,
    subheadline: project.subheadline,
    success_message: project.success_message,
    accent: project.accent,
    website: project.website,
    brand_note: project.brand_note,
    seats_total: project.seats_total,
    referral_jump: project.referral_jump,
    launch_at: toLocalInput(project.launch_at),
    is_published: project.is_published,
    double_opt_in: project.double_opt_in,
  });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function save() {
    setSaving(true);
    try {
      await clientApi(`/api/projects/${project.slug}`, {
        method: "PATCH",
        body: JSON.stringify({
          ...form,
          launch_at: form.launch_at ? new Date(form.launch_at).toISOString() : null,
        }),
      });
      toast.success("Settings saved.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (
      !confirm(
        `Delete ${project.name}? This removes the waitlist, subscribers, cohorts and email history. This cannot be undone.`,
      )
    )
      return;
    setDeleting(true);
    try {
      await clientApi(`/api/projects/${project.slug}`, { method: "DELETE" });
      toast.success("Project deleted.");
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete.");
      setDeleting(false);
    }
  }

  const publicUrl = `https://waitloop.lengrowth.com/w/${project.slug}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow text-mute">settings</div>
          <h2 className="display mt-2 text-[30px]">Tune the loop.</h2>
          <p className="mt-1 max-w-lg text-[12px] text-mute">
            Everything on the public page is editable. Changes go live immediately.
          </p>
        </div>
        <button
          onClick={save}
          disabled={saving}
          className="btn-lime inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[12px] font-semibold"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          Save changes
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="space-y-4">
          <section className="rounded-2xl border border-line bg-card p-5">
            <div className="eyebrow text-mute">identity</div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="project name">
                <input
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="tagline">
                <input
                  value={form.tagline}
                  onChange={(e) => set("tagline", e.target.value)}
                  className={inputClass}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="description" hint="Used in metadata and the public page.">
                  <textarea
                    value={form.description}
                    onChange={(e) => set("description", e.target.value)}
                    rows={2}
                    className="w-full rounded-xl border border-line bg-card px-3 py-2 text-[12.5px] outline-none focus:border-ink"
                  />
                </Field>
              </div>
              <Field label="website">
                <input
                  value={form.website}
                  onChange={(e) => set("website", e.target.value)}
                  placeholder="https://"
                  className={inputClass}
                />
              </Field>
              <Field label="brand note" hint="Small line under the headline.">
                <input
                  value={form.brand_note}
                  onChange={(e) => set("brand_note", e.target.value)}
                  className={inputClass}
                />
              </Field>
              <div className="sm:col-span-2">
                <span className="eyebrow mb-1.5 block text-[8px] text-mute">accent</span>
                <div className="flex items-center gap-2">
                  {ACCENTS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => set("accent", color)}
                      className={cn(
                        "h-8 w-8 rounded-full border-2 transition-transform",
                        form.accent === color ? "scale-110 border-ink" : "border-transparent",
                      )}
                      style={{ background: color }}
                    />
                  ))}
                  <input
                    value={form.accent}
                    onChange={(e) => set("accent", e.target.value)}
                    className="mono ml-2 h-8 w-24 rounded-lg border border-line bg-card px-2 text-[10px] outline-none focus:border-ink"
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-card p-5">
            <div className="eyebrow text-mute">public page</div>
            <div className="mt-4 space-y-3">
              <Field label="headline">
                <input
                  value={form.headline}
                  onChange={(e) => set("headline", e.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="subheadline">
                <textarea
                  value={form.subheadline}
                  onChange={(e) => set("subheadline", e.target.value)}
                  rows={2}
                  className="w-full rounded-xl border border-line bg-card px-3 py-2 text-[12.5px] outline-none focus:border-ink"
                />
              </Field>
              <Field label="success message">
                <input
                  value={form.success_message}
                  onChange={(e) => set("success_message", e.target.value)}
                  className={inputClass}
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="total seats">
                  <input
                    type="number"
                    min="1"
                    value={form.seats_total}
                    onChange={(e) => set("seats_total", Number(e.target.value))}
                    className={inputClass}
                  />
                </Field>
                <Field label="displayed jump per referral">
                  <input
                    type="number"
                    min="1"
                    value={form.referral_jump}
                    onChange={(e) => set("referral_jump", Number(e.target.value))}
                    className={inputClass}
                  />
                </Field>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-card p-5">
            <div className="eyebrow text-mute">growth & access</div>
            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between gap-4 rounded-xl border border-line bg-paper-2 px-4 py-3">
                <div>
                  <div className="text-[12px] font-medium">Double opt-in</div>
                  <div className="text-[10.5px] text-mute">
                    Require email confirmation before counting a referral. Recommended.
                  </div>
                </div>
                <Switch
                  checked={form.double_opt_in}
                  onCheckedChange={(c) => set("double_opt_in", c)}
                />
              </div>
              <div className="flex items-center justify-between gap-4 rounded-xl border border-line bg-paper-2 px-4 py-3">
                <div>
                  <div className="text-[12px] font-medium">Publicly listed</div>
                  <div className="text-[10.5px] text-mute">
                    Turn off to take the waitlist page offline.
                  </div>
                </div>
                <Switch
                  checked={form.is_published}
                  onCheckedChange={(c) => set("is_published", c)}
                />
              </div>
              <Field label="launch date" hint="Drives the countdown and launch nudge.">
                <input
                  type="datetime-local"
                  value={form.launch_at}
                  onChange={(e) => set("launch_at", e.target.value)}
                  className={inputClass}
                />
              </Field>
            </div>
          </section>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-ink bg-ink p-5 text-paper">
            <div className="eyebrow text-paper/40">public link</div>
            <div className="mt-2 break-all rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-[10.5px] text-paper/70">
              {publicUrl}
            </div>
            <div className="mt-2">
              <CopyButton value={publicUrl} label="Copy link" dark />
            </div>
            <p className="mt-4 text-[10.5px] leading-relaxed text-paper/40">
              This is the page you share. Every visitor who joins gets a position and a referral
              link of their own.
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-card p-5">
            <div className="eyebrow text-mute">project</div>
            <div className="mt-3 space-y-2 text-[11px]">
              {[
                ["slug", project.slug],
                ["created", new Date(project.created_at).toLocaleDateString("en-US")],
                ["id", project.id.slice(0, 10)],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3">
                  <span className="text-mute">{label}</span>
                  <span className="mono truncate text-[10px]">{value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-ember/25 bg-ember/[0.04] p-5">
            <div className="flex items-center gap-2 text-[12px] font-medium text-ember">
              <AlertTriangle className="h-3.5 w-3.5" /> Danger zone
            </div>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-mute">
              Deleting removes the waitlist, every subscriber, cohort and email log. There is no
              undo.
            </p>
            <button
              onClick={remove}
              disabled={deleting}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-ember/30 bg-card px-3 py-2 text-[11px] font-medium text-ember hover:bg-ember/10"
            >
              {deleting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
              Delete project
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
