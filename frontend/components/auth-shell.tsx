import Link from "next/link";
import { Logo, LoopMark } from "@/components/brand";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.04fr_0.96fr]">
      <aside className="relative hidden overflow-hidden bg-ink p-10 text-paper lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute inset-0 grid-bg-dark opacity-50" />
        <div className="pointer-events-none absolute -bottom-52 -left-40 h-[620px] w-[620px] rounded-full border border-white/[0.07]" />
        <div className="pointer-events-none absolute -bottom-32 -left-24 h-[460px] w-[460px] rounded-full border border-lime/15" />

        <div className="relative">
          <Logo inverted />
        </div>

        <div className="relative max-w-md">
          <LoopMark className="h-10 w-10 animate-spin-slow" color="#C8FF4D" stroke="#F2EFE6" />
          <blockquote className="display mt-8 text-[clamp(2rem,3.2vw,3rem)] text-paper">
            The quiet before launch is where demand is{" "}
            <span className="serif-accent text-lime">won.</span>
          </blockquote>
          <p className="mt-5 max-w-sm text-[13px] leading-relaxed text-paper/45">
            Waitloop gives early-access products a private growth loop: referral jumps, invite
            waves, milestone drops, and the analytics to see what compounds.
          </p>
        </div>

        <div className="relative grid grid-cols-3 gap-4 border-t border-white/10 pt-6">
          {[
            ["01", "referral jumps"],
            ["02", "invite waves"],
            ["03", "launch analytics"],
          ].map(([value, label]) => (
            <div key={label}>
              <div className="mono text-[18px] text-paper">{value}</div>
              <div className="eyebrow mt-1 text-[8px] text-paper/30">{label}</div>
            </div>
          ))}
        </div>
      </aside>

      <main className="flex flex-col bg-paper">
        <div className="flex items-center justify-between px-6 py-5 lg:hidden">
          <Logo />
          <Link href="/" className="text-[12px] text-mute">
            ← Home
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-6 py-10">
          <div className="w-full max-w-[380px]">{children}</div>
        </div>
        <div className="px-6 pb-6 text-center text-[10.5px] text-mute">
          <span className="mono">waitloop · a private growth loop</span>
        </div>
      </main>
    </div>
  );
}
