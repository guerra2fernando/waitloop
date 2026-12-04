import Link from "next/link";
import { cn } from "@/lib/utils";

export function LoopMark({
  className,
  color = "#C8FF4D",
  stroke = "#0D0D0F",
}: {
  className?: string;
  color?: string;
  stroke?: string;
}) {
  return (
    <svg viewBox="0 0 40 40" className={cn("h-7 w-7", className)} aria-hidden="true">
      <circle cx="20" cy="20" r="13" fill="none" stroke={stroke} strokeWidth="3.2" opacity="0.22" />
      <path
        d="M20 7a13 13 0 0 1 13 13"
        fill="none"
        stroke={stroke}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M20 33A13 13 0 0 1 7 20"
        fill="none"
        stroke={color}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx="33" cy="20" r="3" fill={color} />
    </svg>
  );
}

export function Logo({
  href = "/",
  inverted = false,
  className,
}: {
  href?: string;
  inverted?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center gap-2.5 text-[17px] font-semibold tracking-[-0.03em]",
        inverted ? "text-paper" : "text-ink",
        className,
      )}
    >
      <LoopMark
        className="h-6 w-6 transition-transform duration-500 group-hover:rotate-90"
        color="#C8FF4D"
        stroke={inverted ? "#F2EFE6" : "#0D0D0F"}
      />
      <span>
        waitloop<span className="text-lime-deep">.</span>
      </span>
    </Link>
  );
}
