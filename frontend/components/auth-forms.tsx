"use client";

import { ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { clientApi } from "@/lib/api";
import type { User } from "@/lib/types";

type AuthResponse = { user: User; token: string };

function Field({
  label,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="block">
      <span className="eyebrow mb-1.5 block text-[9px] text-mute">{label}</span>
      <input
        {...props}
        className="h-11 w-full rounded-xl border border-line bg-card px-3.5 text-[13.5px] outline-none transition-colors placeholder:text-mute/60 focus:border-ink"
      />
    </label>
  );
}

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await clientApi<AuthResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      toast.success("Welcome back.");
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not log in.");
      setLoading(false);
    }
  }

  function useDemo() {
    setEmail("demo@waitloop.dev");
    setPassword("waitloop");
  }

  return (
    <div>
      <div className="eyebrow text-mute">the operator side</div>
      <h1 className="display mt-3 text-[38px]">Welcome back.</h1>
      <p className="mt-2 text-[13px] text-mute">
        Your queue has been moving while you were away.
      </p>

      <form onSubmit={submit} className="mt-8 space-y-3">
        <Field
          label="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          label="password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p className="text-[12px] text-ember">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="btn-lime mt-1 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-[13px] font-semibold"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Log in <ArrowRight className="h-4 w-4" /></>}
        </button>
      </form>

      <button
        type="button"
        onClick={useDemo}
        className="mt-3 w-full rounded-xl border border-dashed border-line px-3 py-2.5 text-[11.5px] text-mute transition-colors hover:border-ink/30 hover:text-ink"
      >
        Try the demo workspace — <span className="mono">demo@waitloop.dev / waitloop</span>
      </button>

      <p className="mt-6 text-center text-[12px] text-mute">
        New here?{" "}
        <Link href="/register" className="font-medium text-ink underline-offset-4 hover:underline">
          Create your loop
        </Link>
      </p>
    </div>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await clientApi<AuthResponse>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, password }),
      });
      toast.success("Your workspace is ready.");
      router.push("/dashboard?welcome=1");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create your account.");
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="eyebrow text-mute">start a loop</div>
      <h1 className="display mt-3 text-[38px]">Make waiting worth it.</h1>
      <p className="mt-2 text-[13px] text-mute">
        Create a waitlist, open a wave, and watch the queue compound.
      </p>

      <form onSubmit={submit} className="mt-8 space-y-3">
        <Field
          label="name"
          required
          autoComplete="name"
          placeholder="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Field
          label="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          label="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p className="text-[12px] text-ember">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="btn-lime mt-1 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-[13px] font-semibold"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Create your loop <ArrowRight className="h-4 w-4" /></>}
        </button>
      </form>

      <p className="mt-6 text-center text-[12px] text-mute">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-ink underline-offset-4 hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
