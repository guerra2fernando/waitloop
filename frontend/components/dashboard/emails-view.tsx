"use client";

import {
  Eye,
  Inbox,
  Loader2,
  Mail,
  Play,
  Save,
  Send,
  Sparkles,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { clientApi } from "@/lib/api";
import { timeAgo, titleCase } from "@/lib/format";
import type { EmailLog, EmailTemplate, NudgeRule } from "@/lib/types";
import { cn } from "@/lib/utils";

const VARIABLES = [
  "first_name",
  "position",
  "queue_size",
  "referral_link",
  "milestone_title",
  "milestone_reward",
  "invite_url",
  "cohort_name",
  "days",
];

export function EmailsView({ slug }: { slug: string }) {
  const [tab, setTab] = useState<"templates" | "nudges" | "outbox">("templates");
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [rules, setRules] = useState<NudgeRule[]>([]);
  const [logs, setLogs] = useState<EmailLog[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [t, r, l] = await Promise.all([
        clientApi<EmailTemplate[]>(`/api/projects/${slug}/emails/templates`),
        clientApi<NudgeRule[]>(`/api/projects/${slug}/emails/rules`),
        clientApi<EmailLog[]>(`/api/projects/${slug}/emails/outbox?limit=60`),
      ]);
      setTemplates(t);
      setRules(r);
      setLogs(l);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load email settings.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  const consoleMode = logs.length > 0 && logs.every((l) => l.provider === "console");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow text-mute">emails</div>
          <h2 className="display mt-2 text-[30px]">Keep the list warm.</h2>
          <p className="mt-1 max-w-lg text-[12px] text-mute">
            Transactional emails and lifecycle nudges, all editable. Every send lands in the
            outbox with the template and reason.
          </p>
        </div>
        <div className="flex gap-1 rounded-xl border border-line bg-card p-1">
          {(
            [
              ["templates", "Templates", Mail],
              ["nudges", "Nudges", Zap],
              ["outbox", "Outbox", Inbox],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] transition-colors",
                tab === key ? "bg-ink text-paper" : "text-mute hover:text-ink",
              )}
            >
              <Icon className="h-3 w-3" /> {label}
              {key === "outbox" && logs.length > 0 && (
                <span className="mono text-[9px] opacity-60">{logs.length}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {consoleMode && (
        <div className="rounded-xl border border-lime-deep/25 bg-lime/15 px-4 py-2.5 text-[11px] text-mute">
          <span className="font-medium text-ink">Console mode.</span> Emails are rendered and
          captured in the outbox but not delivered. Set{" "}
          <span className="mono text-[10px]">EMAIL_PROVIDER=smtp</span> or{" "}
          <span className="mono text-[10px]">resend</span> with credentials to send for real.
        </div>
      )}

      {loading ? (
        <div className="h-[420px] animate-pulse rounded-2xl border border-line bg-card" />
      ) : tab === "templates" ? (
        <TemplatesTab slug={slug} templates={templates} onReload={load} />
      ) : tab === "nudges" ? (
        <NudgesTab slug={slug} rules={rules} onReload={load} />
      ) : (
        <OutboxTab logs={logs} />
      )}
    </div>
  );
}

function TemplatesTab({
  slug,
  templates,
  onReload,
}: {
  slug: string;
  templates: EmailTemplate[];
  onReload: () => void;
}) {
  const [selectedKey, setSelectedKey] = useState(templates[0]?.key ?? "");
  const selected = useMemo(
    () => templates.find((t) => t.key === selectedKey) ?? templates[0],
    [templates, selectedKey],
  );
  const [subject, setSubject] = useState(selected?.subject ?? "");
  const [body, setBody] = useState(selected?.body ?? "");
  const [enabled, setEnabled] = useState(selected?.enabled ?? true);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<{ subject: string; html: string; text: string } | null>(null);
  const [testOpen, setTestOpen] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (!selected) return;
    setSubject(selected.subject);
    setBody(selected.body);
    setEnabled(selected.enabled);
  }, [selected]);

  async function save() {
    if (!selected) return;
    setSaving(true);
    try {
      await clientApi(`/api/projects/${slug}/emails/templates/${selected.key}`, {
        method: "PATCH",
        body: JSON.stringify({ subject, body, enabled }),
      });
      toast.success("Template saved.");
      onReload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  async function doPreview() {
    if (!selected) return;
    try {
      const res = await clientApi<{ subject: string; html: string; text: string }>(
        `/api/projects/${slug}/emails/templates/${selected.key}/preview`,
        { method: "POST" },
      );
      setPreview(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not render preview.");
    }
  }

  async function sendTest() {
    if (!selected) return;
    setTesting(true);
    try {
      const log = await clientApi<EmailLog>(`/api/projects/${slug}/emails/test`, {
        method: "POST",
        body: JSON.stringify({ to: testEmail, template_key: selected.key }),
      });
      toast.success(
        log.status === "logged"
          ? "Rendered and captured in the outbox (console mode)."
          : "Test email sent.",
      );
      setTestOpen(false);
      onReload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send the test.");
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[250px_1fr]">
      <div className="rounded-2xl border border-line bg-card p-2">
        <div className="eyebrow px-2 py-2 text-[8px] text-mute">all templates</div>
        <div className="space-y-0.5">
          {templates.map((t) => (
            <button
              key={t.key}
              onClick={() => setSelectedKey(t.key)}
              className={cn(
                "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[11.5px] transition-colors",
                selected?.key === t.key
                  ? "bg-ink text-paper"
                  : "text-mute hover:bg-paper hover:text-ink",
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  t.enabled ? "bg-lime-deep" : "bg-mute/30",
                )}
              />
              <span className="flex-1 truncate">{t.name || titleCase(t.key)}</span>
              <span
                className={cn(
                  "mono text-[8px]",
                  selected?.key === t.key ? "text-paper/40" : "text-mute/50",
                )}
              >
                {t.key}
              </span>
            </button>
          ))}
        </div>
      </div>

      {selected && (
        <div className="rounded-2xl border border-line bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold">{selected.name || titleCase(selected.key)}</span>
              <span className="mono text-[9px] text-mute">{selected.key}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                <Switch checked={enabled} onCheckedChange={setEnabled} size="sm" />
                <span className="text-[10.5px] text-mute">enabled</span>
              </div>
              <button
                onClick={doPreview}
                className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-[10.5px] text-mute hover:text-ink"
              >
                <Eye className="h-3 w-3" /> Preview
              </button>
              <button
                onClick={() => setTestOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-[10.5px] text-mute hover:text-ink"
              >
                <Send className="h-3 w-3" /> Test
              </button>
              <button
                onClick={save}
                disabled={saving}
                className="btn-lime inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[10.5px] font-semibold"
              >
                {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                Save
              </button>
            </div>
          </div>

          <div className="space-y-3 p-4">
            <label className="block">
              <span className="eyebrow mb-1.5 block text-[8px] text-mute">subject</span>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="h-10 w-full rounded-xl border border-line bg-paper-2 px-3 text-[13px] outline-none focus:border-ink"
              />
            </label>
            <label className="block">
              <span className="eyebrow mb-1.5 block text-[8px] text-mute">body</span>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={16}
                className="w-full rounded-xl border border-line bg-paper-2 px-3 py-2.5 font-mono text-[11.5px] leading-relaxed outline-none focus:border-ink"
              />
            </label>
            <div>
              <div className="eyebrow mb-1.5 text-[8px] text-mute">insert a variable</div>
              <div className="flex flex-wrap gap-1">
                {VARIABLES.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setBody((b) => `${b}{{ ${v} }}`)}
                    className="mono rounded-md border border-line bg-paper px-1.5 py-1 text-[9px] text-mute hover:border-ink/30 hover:text-ink"
                  >
                    {`{{ ${v} }}`}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-[10px] text-mute">
              Blank line = new paragraph. URLs become links automatically. The email shell uses
              your project name and accent.
            </p>
          </div>
        </div>
      )}

      <Dialog open={Boolean(preview)} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="sm:max-w-[640px]">
          <DialogHeader>
            <DialogTitle className="text-[17px]">{preview?.subject}</DialogTitle>
            <DialogDescription className="text-[11.5px]">
              Rendered with the top subscriber in your queue.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-hidden rounded-xl border border-line bg-white">
            <iframe
              title="Email preview"
              srcDoc={preview?.html ?? ""}
              className="h-[52vh] w-full"
            />
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={testOpen} onOpenChange={setTestOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-[17px]">Send a test</DialogTitle>
            <DialogDescription className="text-[11.5px]">
              Uses the current saved template. Save first if you just edited it.
            </DialogDescription>
          </DialogHeader>
          <input
            type="email"
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            placeholder="you@company.com"
            className="h-10 w-full rounded-xl border border-line bg-card px-3 text-[13px] outline-none focus:border-ink"
          />
          <DialogFooter>
            <button
              onClick={() => setTestOpen(false)}
              className="rounded-xl border border-line px-4 py-2 text-[12px] text-mute"
            >
              Cancel
            </button>
            <button
              onClick={sendTest}
              disabled={testing || !testEmail}
              className="btn-lime inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[12px] font-semibold disabled:opacity-50"
            >
              {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              Send test
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function NudgesTab({
  slug,
  rules,
  onReload,
}: {
  slug: string;
  rules: NudgeRule[];
  onReload: () => void;
}) {
  const [running, setRunning] = useState(false);
  const [local, setLocal] = useState(rules);

  useEffect(() => setLocal(rules), [rules]);

  async function toggle(rule: NudgeRule, checked: boolean) {
    setLocal((prev) => prev.map((r) => (r.id === rule.id ? { ...r, enabled: checked } : r)));
    try {
      await clientApi(`/api/projects/${slug}/emails/rules/${rule.id}`, {
        method: "PATCH",
        body: JSON.stringify({ enabled: checked }),
      });
    } catch {
      toast.error("Could not update the rule.");
      onReload();
    }
  }

  async function saveDelay(rule: NudgeRule, hours: number) {
    try {
      await clientApi(`/api/projects/${slug}/emails/rules/${rule.id}`, {
        method: "PATCH",
        body: JSON.stringify({ delay_hours: hours }),
      });
      toast.success("Delay updated.");
      onReload();
    } catch {
      toast.error("Could not update the delay.");
    }
  }

  async function runNow() {
    setRunning(true);
    try {
      const res = await clientApi<{ trigger: string; sent: number; scanned: number; skipped: number }[]>(
        `/api/projects/${slug}/emails/run`,
        { method: "POST" },
      );
      const sent = res.reduce((s, r) => s + r.sent, 0);
      const scanned = res.reduce((s, r) => s + r.scanned, 0);
      toast.success(`Engine run: ${sent} sent, ${scanned} scanned.`);
      onReload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not run the engine.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink bg-ink px-5 py-4 text-paper">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime text-ink">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="text-[12.5px] font-medium">Lifecycle engine</div>
            <div className="text-[10.5px] text-paper/40">
              Sweeps every 3 minutes · suppression 20h · max 2 emails/day
            </div>
          </div>
        </div>
        <button
          onClick={runNow}
          disabled={running}
          className="inline-flex items-center gap-1.5 rounded-lg bg-lime px-3 py-2 text-[11px] font-semibold text-ink disabled:opacity-60"
        >
          {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
          Run now
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-card">
        {local.map((rule) => (
          <div
            key={rule.id}
            className="flex flex-wrap items-center gap-4 border-b border-line px-4 py-3.5 last:border-0"
          >
            <Switch checked={rule.enabled} onCheckedChange={(c) => toggle(rule, c)} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="text-[12px] font-medium">{rule.label ?? titleCase(rule.trigger)}</div>
              <div className="mono mt-0.5 text-[9px] text-mute">
                {rule.trigger} → {rule.template_key}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min="0"
                defaultValue={rule.delay_hours}
                onBlur={(e) => {
                  const hours = Number(e.target.value);
                  if (hours !== rule.delay_hours) saveDelay(rule, hours);
                }}
                className="h-8 w-14 rounded-lg border border-line bg-paper px-2 text-center text-[11px] outline-none focus:border-ink"
              />
              <span className="text-[10px] text-mute">hours</span>
            </div>
            <div className="w-16 text-right">
              <div className="mono text-[11px]">{rule.sent_total}</div>
              <div className="eyebrow text-[6.5px] text-mute">sent</div>
            </div>
            <div className="w-20 text-right text-[9.5px] text-mute">
              {rule.last_run_at ? timeAgo(rule.last_run_at) : "never run"}
            </div>
          </div>
        ))}
        {local.length === 0 && (
          <p className="px-4 py-8 text-center text-[11.5px] text-mute">No rules configured.</p>
        )}
      </div>

      <p className="text-[10.5px] leading-relaxed text-mute">
        The engine only sends when a rule matches, the subscriber is eligible, and the suppression
        window has passed. Transactional emails (confirmation, invites, milestone drops) bypass
        suppression but are still logged.
      </p>
    </div>
  );
}

function OutboxTab({ logs }: { logs: EmailLog[] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-card">
      <div className="thin-scroll overflow-x-auto">
        <table className="w-full min-w-[760px] text-left">
          <thead>
            <tr className="border-b border-line bg-paper/60">
              {["sent", "to", "template", "subject", "status", "provider"].map((h) => (
                <th key={h} className="eyebrow px-4 py-2.5 text-[8px] font-normal text-mute">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line/70">
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="whitespace-nowrap px-4 py-2.5 text-[10.5px] text-mute">
                  {timeAgo(log.created_at)}
                </td>
                <td className="px-4 py-2.5 text-[11px]">{log.to_email}</td>
                <td className="mono px-4 py-2.5 text-[9.5px] text-mute">{log.template_key}</td>
                <td className="max-w-[280px] truncate px-4 py-2.5 text-[11px]">{log.subject}</td>
                <td className="px-4 py-2.5">
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[9px]",
                      log.status === "sent"
                        ? "border-lime-deep/40 bg-lime/40"
                        : log.status === "logged"
                          ? "border-line bg-paper text-mute"
                          : "border-ember/30 bg-ember/10 text-ember",
                    )}
                  >
                    {log.status}
                  </span>
                </td>
                <td className="mono px-4 py-2.5 text-[9.5px] text-mute">{log.provider}</td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-[11.5px] text-mute">
                  No emails yet. The outbox fills as subscribers confirm, refer and unlock drops.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
