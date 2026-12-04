import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://waitloop.lengrowth.com";

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: "Waitloop — a waitlist that grows itself",
    template: "%s · Waitloop",
  },
  description:
    "A private growth loop for early-access products. Referral queue jumps, cohort invite waves, milestone drops and launch analytics.",
  keywords: [
    "waitlist",
    "referral",
    "growth",
    "early access",
    "launch",
    "product launch",
  ],
  openGraph: {
    title: "Waitloop — a waitlist that grows itself",
    description:
      "Turn a static queue into a compounding acquisition channel. Referral jumps, invite waves, milestone drops, launch analytics.",
    url: baseUrl,
    siteName: "Waitloop",
    type: "website",
    images: [
      {
        url: "/w/waitloop/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Waitloop — a waitlist that grows itself",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Waitloop — a waitlist that grows itself",
    description:
      "Turn a static queue into a compounding acquisition channel.",
    images: ["/w/waitloop/opengraph-image"],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0d0d0f",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#0d0d0f",
              color: "#f2efe6",
              border: "1px solid #2a2a2e",
              borderRadius: "12px",
            },
          }}
        />
      </body>
    </html>
  );
}
