import Link from "next/link";
import { Logo } from "@/components/brand";

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <header className="border-b border-line bg-paper/80 backdrop-blur">
        <div className="mx-auto flex max-w-[1180px] items-center justify-between px-5 py-4 sm:px-8">
          <Logo />
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="hidden rounded-lg px-3 py-2 text-[12.5px] text-mute transition-colors hover:text-ink sm:block"
            >
              Log in
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 rounded-lg border border-ink bg-ink px-3.5 py-2 text-[12px] font-medium text-paper transition-colors hover:bg-ink-2"
            >
              Start your own loop
            </Link>
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1180px] flex-col items-start justify-between gap-3 px-5 py-6 text-[10.5px] text-mute sm:flex-row sm:items-center sm:px-8">
          <span className="mono">powered by waitloop · a waitlist that grows itself</span>
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:text-ink">
              What is Waitloop?
            </Link>
            <span className="mono flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-lime-deep" /> live
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
