import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";

type Series = { key: string; color: string; label: string };

function smoothPath(points: [number, number][]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0][0]} ${points[0][1]}`;
  let d = `M ${points[0][0]} ${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = (p0[0] + p1[0]) / 2;
    d += ` C ${midX} ${p0[1]}, ${midX} ${p1[1]}, ${p1[0]} ${p1[1]}`;
  }
  return d;
}

export function AreaChart({
  data,
  series,
  height = 190,
  showGrid = true,
  labels = true,
}: {
  data: Record<string, number | string>[];
  series: Series[];
  height?: number;
  showGrid?: boolean;
  labels?: boolean;
}) {
  const width = 1000;
  const padX = 4;
  const padTop = 12;
  const padBottom = labels ? 26 : 6;
  const innerW = width - padX * 2;
  const innerH = height - padTop - padBottom;
  const max = Math.max(
    1,
    ...data.flatMap((row) => series.map((s) => Number(row[s.key] ?? 0))),
  );
  const stepX = data.length > 1 ? innerW / (data.length - 1) : innerW;

  const toPoints = (key: string): [number, number][] =>
    data.map((row, i) => [
      padX + i * stepX,
      padTop + innerH - (Number(row[key] ?? 0) / max) * innerH,
    ]);

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        role="img"
        aria-label="Growth over time"
      >
        <defs>
          {series.map((s, idx) => (
            <linearGradient key={s.key} id={`grad-${s.key}-${idx}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity="0.22" />
              <stop offset="100%" stopColor={s.color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>
        {showGrid &&
          [0, 0.25, 0.5, 0.75, 1].map((t) => (
            <line
              key={t}
              x1={padX}
              x2={width - padX}
              y1={padTop + innerH * t}
              y2={padTop + innerH * t}
              stroke="#0D0D0F"
              strokeOpacity="0.07"
              strokeDasharray={t === 1 ? "0" : "3 5"}
            />
          ))}
        {series.map((s, idx) => {
          const points = toPoints(s.key);
          const line = smoothPath(points);
          const area = `${line} L ${padX + innerW} ${padTop + innerH} L ${padX} ${padTop + innerH} Z`;
          return (
            <g key={s.key}>
              <path d={area} fill={`url(#grad-${s.key}-${idx})`} />
              <path
                d={line}
                fill="none"
                stroke={s.color}
                strokeWidth="2"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
              {points.map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r="7" fill="transparent">
                  <title>{`${s.label}: ${data[i]?.[s.key] ?? 0}`}</title>
                </circle>
              ))}
            </g>
          );
        })}
        {labels &&
          data.map((row, i) => {
            if (i % Math.max(1, Math.ceil(data.length / 6)) !== 0 && i !== data.length - 1)
              return null;
            return (
              <text
                key={i}
                x={padX + i * stepX}
                y={height - 6}
                textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"}
                fontSize="9"
                fill="#6B675C"
                fontFamily="var(--font-geist-mono), monospace"
                letterSpacing="0.08em"
              >
                {String(row.date ?? "").slice(5)}
              </text>
            );
          })}
      </svg>
      <div className="mt-2 flex flex-wrap items-center gap-4">
        {series.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5 text-[11px] text-mute">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function Sparkline({
  values,
  className,
  color = "#0D0D0F",
  fill = false,
}: {
  values: number[];
  className?: string;
  color?: string;
  fill?: boolean;
}) {
  const w = 100;
  const h = 32;
  const max = Math.max(1, ...values);
  const step = values.length > 1 ? w / (values.length - 1) : w;
  const points: [number, number][] = values.map((v, i) => [
    i * step,
    h - 2 - (v / max) * (h - 4),
  ]);
  const line = smoothPath(points);
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className={cn("h-8 w-full", className)}
      aria-hidden="true"
    >
      {fill && (
        <path d={`${line} L ${w} ${h} L 0 ${h} Z`} fill={color} fillOpacity="0.08" />
      )}
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth="1.6"
        vectorEffect="non-scaling-stroke"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ProgressRing({
  value,
  size = 132,
  stroke = 9,
  color = "#C8FF4D",
  track = "rgba(13,13,15,0.09)",
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: React.ReactNode;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - (pct / 100) * circumference}
          style={{ transition: "stroke-dashoffset 900ms cubic-bezier(0.16,1,0.3,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

export function FunnelBars({
  stages,
  color = "#0D0D0F",
  dark = false,
}: {
  stages: { stage: string; count: number; key: string }[];
  color?: string;
  dark?: boolean;
}) {
  const max = Math.max(1, ...stages.map((s) => s.count));
  return (
    <div className="space-y-3">
      {stages.map((s, i) => {
        const pct = (s.count / max) * 100;
        const prev = i > 0 ? stages[i - 1].count : s.count;
        const conversion = prev ? s.count / prev : 0;
        return (
          <div key={s.key} className="group">
            <div className="mb-1.5 flex items-baseline justify-between">
              <span className={cn("text-[12px] font-medium", dark && "text-paper")}>{s.stage}</span>
              <span className={cn("mono text-[11px]", dark ? "text-paper/45" : "text-mute")}>
                {formatNumber(s.count)}
                {i > 0 && (
                  <span className={cn("ml-2", dark ? "text-paper/30" : "text-ink/45")}>
                    {(conversion * 100).toFixed(0)}%
                  </span>
                )}
              </span>
            </div>
            <div
              className={cn(
                "h-2.5 w-full overflow-hidden rounded-full",
                dark ? "bg-white/10" : "bg-ink/[0.06]",
              )}
            >
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${Math.max(pct, s.count > 0 ? 2 : 0)}%`,
                  background: color,
                  opacity: 1 - i * 0.12,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
