import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/auth-forms";
import { serverApi } from "@/lib/server-api";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage() {
  try {
    await serverApi("/api/auth/me");
    redirect("/dashboard");
  } catch {
    // not signed in
  }
  return (
    <AuthShell>
      <LoginForm />
    </AuthShell>
  );
}
