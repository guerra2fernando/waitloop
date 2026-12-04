import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { API_URL, ApiError, parse } from "./api";
import type { User } from "./types";

export async function serverApi<T>(path: string, init?: RequestInit): Promise<T> {
  const cookieStore = await cookies();
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...(init?.headers || {}),
      cookie: cookieStore.toString(),
    },
    cache: "no-store",
  });
  return parse<T>(res);
}

export async function requireUser(): Promise<User> {
  try {
    return await serverApi<User>("/api/auth/me");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirect("/login");
    }
    throw error;
  }
}
