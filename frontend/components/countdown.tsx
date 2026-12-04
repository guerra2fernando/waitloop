"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type Parts = { days: number; hours: number; minutes: number; seconds: number };

function parts(target: number): Parts {
  const diff = Math.max(0, target - Date.now());
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff % 86_400_000) / 3_600_000),
    minutes: Math.floor((diff % 3_600_000) / 60_000),
    seconds: Math.floor((diff % 60_000) / 1000),
  };
}

export function Countdown({
  date,
  className,
  compact = false,
}: {
  date: string | null;
  className?: string;
  compact?: boolean;
}) {
  const target = date ? new Date(date).getTime() : 0;
  const [time, setTime] = useState<Parts | null>(null);

  useEffect(() => {
    if (!target) return;
    setTime(parts(target));
    const id = setInterval(() => setTime(parts(target)), 1000);
    return () => clearInterval(id);
  }, [target]);

  if (!date) return null;

  if (compact) {
    return (
      <span className={cn("mono text-[11px] tabular", className)}>
        {time
          ? `${time.days}d ${String(time.hours).padStart(2, "0")}h ${String(time.minutes).padStart(2, "0")}m`
          : "—"}
      </span>
    );
  }

  const cells = [
    { label: "days", value: time?.days },
    { label: "hrs", value: time?.hours },
    { label: "min", value: time?.minutes },
    { label: "sec", value: time?.seconds },
  ];

  return (
    <div className={cn("flex items-center gap-2", className)}>
      {cells.map((cell) => (
        <div
          key={cell.label}
          className="min-w-[52px] rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-2 text-center"
        >
          <div className="mono text-[18px] leading-none tabular text-paper">
            {cell.value === undefined ? "--" : String(cell.value).padStart(2, "0")}
          </div>
          <div className="eyebrow mt-1 text-[8px] text-paper/45">{cell.label}</div>
        </div>
      ))}
    </div>
  );
}
