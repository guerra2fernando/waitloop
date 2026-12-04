import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { RegisterForm } from "@/components/auth-forms";
import { serverApi } from "@/lib/server-api";

export const metadata: Metadata = { title: "Create your loop" };

export default async function RegisterPage() {
  try {
    await serverApi("/api/auth/me");
    redirect("/dashboard");
  } catch {
    // not signed in
  }
  return (
    <AuthShell>
      <RegisterForm />
    </AuthShell>
  );
}
