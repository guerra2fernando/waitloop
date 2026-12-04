"use client";

import { useCallback, useEffect, useState } from "react";
import { clientApi } from "./api";
import type { JoinOut, SubscriberStatus } from "./types";

const REF_KEY = "waitloop_ref";
const REF_TTL = 30 * 24 * 60 * 60 * 1000;

export function captureRef() {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams(window.location.search);
  const ref = params.get("ref");
  if (ref) {
    localStorage.setItem(
      REF_KEY,
      JSON.stringify({ code: ref.toUpperCase(), exp: Date.now() + REF_TTL }),
    );
  }
}

export function storedRef(): string {
  if (typeof window === "undefined") return "";
  try {
    const raw = localStorage.getItem(REF_KEY);
    if (!raw) return "";
    const parsed = JSON.parse(raw) as { code: string; exp: number };
    if (!parsed.exp || parsed.exp < Date.now()) {
      localStorage.removeItem(REF_KEY);
      return "";
    }
    return parsed.code;
  } catch {
    return "";
  }
}

export function useWaitlist(slug: string) {
  const [status, setStatus] = useState<SubscriberStatus | null>(null);
  const [result, setResult] = useState<JoinOut | null>(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);

  const storageKey = `waitloop_code:${slug}`;

  const load = useCallback(
    async (refCode: string) => {
      try {
        const data = await clientApi<SubscriberStatus>(
          `/api/public/projects/${slug}/status/${refCode}`,
        );
        setStatus(data);
        if (data.status !== "pending") {
          setResult((prev) => ({
            ok: true,
            status: data.status,
            message: prev?.message || "",
            ref_code: data.ref_code,
            position: data.position,
            referral_link: data.referral_link,
            needs_confirm: false,
            already_joined: true,
          }));
        }
        return data;
      } catch {
        return null;
      }
    },
    [slug],
  );

  useEffect(() => {
    captureRef();
    const params = new URLSearchParams(window.location.search);
    const urlCode = params.get("code");
    if (urlCode) {
      localStorage.setItem(storageKey, urlCode.toUpperCase());
    }
    const saved = urlCode?.toUpperCase() || localStorage.getItem(storageKey);
    if (saved) {
      setCode(saved);
      load(saved).finally(() => setChecking(false));
    } else {
      setChecking(false);
    }
  }, [storageKey, load]);

  const join = useCallback(
    async (input: { email: string; name?: string; source?: string }) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams(window.location.search);
        const res = await clientApi<JoinOut>(`/api/public/projects/${slug}/join`, {
          method: "POST",
          body: JSON.stringify({
            email: input.email,
            name: input.name || "",
            source: input.source || "public",
            ref: storedRef(),
            utm_source: params.get("utm_source") || "",
            utm_medium: params.get("utm_medium") || "",
            utm_campaign: params.get("utm_campaign") || "",
          }),
        });
        setResult(res);
        if (res.ref_code) {
          localStorage.setItem(storageKey, res.ref_code);
          setCode(res.ref_code);
        }
        if (!res.needs_confirm) {
          await load(res.ref_code);
        }
        return res;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Something went wrong.";
        setError(message);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [slug, storageKey, load],
  );

  const refresh = useCallback(async () => {
    if (!code) return null;
    return load(code);
  }, [code, load]);

  const reset = useCallback(() => {
    localStorage.removeItem(storageKey);
    setStatus(null);
    setResult(null);
    setCode(null);
    setError(null);
  }, [storageKey]);

  return { status, result, loading, checking, error, join, refresh, reset, code };
}
