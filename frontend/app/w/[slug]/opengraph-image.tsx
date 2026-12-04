import { ImageResponse } from "next/og";
import { publicApi } from "@/lib/api";
import type { PublicProject } from "@/lib/types";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Join the waitlist";

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let project: PublicProject | null = null;
  try {
    project = await publicApi<PublicProject>(`/api/public/projects/${slug}`);
  } catch {
    project = null;
  }

  const name = project?.name ?? "Waitloop";
  const headline = project?.headline ?? "The waitlist that grows itself.";
  const count = project?.waitlist_count ?? 1842;
  const accent = project?.accent ?? "#C8FF4D";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0d0d0f",
          color: "#f2efe6",
          padding: "64px 72px",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            right: -140,
            top: -180,
            width: 620,
            height: 620,
            borderRadius: 999,
            border: "1px solid rgba(255,255,255,0.12)",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: -40,
            top: -80,
            width: 420,
            height: 420,
            borderRadius: 999,
            border: `1px solid ${accent}55`,
          }}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 22,
              height: 22,
              borderRadius: 999,
              border: `5px solid ${accent}`,
            }}
          />
          <div
            style={{
              fontSize: 22,
              letterSpacing: "-0.02em",
              fontWeight: 600,
              display: "flex",
              alignItems: "baseline",
            }}
          >
            waitloop<span style={{ color: accent }}>.</span>
          </div>
          <div
            style={{
              marginLeft: "auto",
              fontSize: 14,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "rgba(242,239,230,0.4)",
            }}
          >
            {slug}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 860 }}>
          <div
            style={{
              fontSize: 14,
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: accent,
            }}
          >
            {`${name} · private beta`}
          </div>
          <div
            style={{
              fontSize: 76,
              lineHeight: 0.98,
              letterSpacing: "-0.05em",
              fontWeight: 600,
            }}
          >
            {headline}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.14)",
            paddingTop: 28,
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
            <div style={{ fontSize: 54, fontWeight: 600, letterSpacing: "-0.04em" }}>
              {count.toLocaleString("en-US")}
            </div>
            <div style={{ fontSize: 18, color: "rgba(242,239,230,0.45)" }}>in line</div>
          </div>
          <div
            style={{
              background: accent,
              color: "#0d0d0f",
              padding: "12px 20px",
              borderRadius: 12,
              fontSize: 17,
              fontWeight: 600,
            }}
          >
            Join the loop →
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
