import Link from "next/link";
import { LoopMark } from "@/components/brand";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ink px-6 text-paper">
      <LoopMark className="h-10 w-10 animate-spin-slow" color="#C8FF4D" stroke="#F2EFE6" />
      <div className="mono mt-6 text-[10px] tracking-[0.2em] text-paper/35">404 · OFF THE LOOP</div>
      <h1 className="display mt-4 max-w-lg text-center text-[clamp(2.2rem,5vw,3.6rem)]">
        This page never joined the queue.
      </h1>
      <p className="mt-4 max-w-sm text-center text-[13px] text-paper/45">
        The link may have expired, or the waitlist was taken offline. The loop is still running
        somewhere else.
      </p>
      <div className="mt-8 flex gap-2">
        <Link href="/" className="btn-lime rounded-xl px-4 py-2.5 text-[12.5px] font-semibold">
          Back to Waitloop
        </Link>
        <Link
          href="/login"
          className="rounded-xl border border-white/15 px-4 py-2.5 text-[12.5px] text-paper/70 hover:text-paper"
        >
          Operator login
        </Link>
      </div>
    </div>
  );
}
