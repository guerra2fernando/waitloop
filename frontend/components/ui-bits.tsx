import { cn } from "@/lib/utils";

export function Eyebrow({
  children,
  className,
  dot = false,
}: {
  children: React.ReactNode;
  className?: string;
  dot?: boolean;
}) {
  return (
    <div className={cn("eyebrow flex items-center gap-2 text-mute", className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-ember animate-pulse-soft" />}
      {children}
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
  className,
  accent,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  className?: string;
  accent?: string;
}) {
  return (
    <div className={cn("rounded-2xl border border-line bg-card p-5", className)}>
      <div className="eyebrow text-mute">{label}</div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="text-[30px] leading-none font-semibold tracking-[-0.04em] tnum">
          {value}
        </div>
        {accent && (
          <span className="h-2 w-2 rounded-full" style={{ background: accent }} />
        )}
      </div>
      {hint && <div className="mt-2 text-[11.5px] text-mute">{hint}</div>}
    </div>
  );
}

export function Pill({
  children,
  tone = "default",
  className,
}: {
  children: React.ReactNode;
  tone?: "default" | "lime" | "dark" | "ember" | "muted";
  className?: string;
}) {
  const tones: Record<string, string> = {
    default: "border-line bg-card text-ink",
    lime: "border-lime-deep/40 bg-lime/50 text-ink",
    dark: "border-ink bg-ink text-paper",
    ember: "border-ember/30 bg-ember/10 text-ember",
    muted: "border-line bg-transparent text-mute",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-medium tracking-[0.02em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  className,
  align = "left",
}: {
  eyebrow: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  className?: string;
  align?: "left" | "center";
}) {
  return (
    <div className={cn(align === "center" && "mx-auto text-center", className)}>
      <Eyebrow className={cn(align === "center" && "justify-center")} dot>
        {eyebrow}
      </Eyebrow>
      <h2 className="display mt-4 text-[clamp(2rem,4vw,3.4rem)]">{title}</h2>
      {description && (
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-mute">{description}</p>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-card/50 px-6 py-14 text-center">
      <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-full border border-line bg-paper text-mute">
        ◌
      </div>
      <h3 className="text-[15px] font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-[13px] text-mute">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function MetricDelta({
  value,
  suffix = "",
}: {
  value: number;
  suffix?: string;
}) {
  const positive = value >= 0;
  return (
    <span
      className={cn(
        "mono inline-flex items-center gap-1 text-[11px]",
        positive ? "text-lime-deep" : "text-ember",
      )}
    >
      {positive ? "↗" : "↘"} {Math.abs(value)}
      {suffix}
    </span>
  );
}
