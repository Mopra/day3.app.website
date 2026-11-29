import type { Metadata } from "next";
import { Geist, Instrument_Serif } from "next/font/google";
import Script from "next/script";
import "./globals.css";

import { CtaTracking } from "@/components/analytics/cta-tracking";
import { GoogleAnalytics } from "@/components/analytics/google-analytics";
import { JsonLd, siteGraphSchema } from "@/components/seo/json-ld";
import { siteConfig } from "@/lib/site";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  // Normal only. Nothing sets the serif in italic, and each style is another
  // preloaded font file racing the hero on a slow connection.
  style: "normal",
  variable: "--font-instrument-serif",
  display: "swap",
});

const siteUrl = "https://day3.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "day3 · Email marketing billed by what you send",
    template: "%s · day3",
  },
  description:
    "Product updates and transactional email from one verified domain. Unlimited subscribers, priced by emails sent. Plans start at $1/mo.",
  keywords: [
    "email marketing",
    "transactional email API",
    "newsletter",
    "email campaigns",
    "send-based pricing",
    "startups",
    "indie developers",
  ],
  openGraph: {
    title: "day3 · Email marketing billed by what you send",
    description:
      "Unlimited subscribers, billed by emails sent rather than list size. Plans start at $1/mo.",
    url: siteUrl,
    siteName: "day3",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "day3 · Email marketing billed by what you send",
    description:
      "Unlimited subscribers, billed by emails sent. Plans start at $1/mo.",
  },
  robots: { index: true, follow: true },
  /*
    Deliberately no `alternates` here. Next.js inherits metadata fields from the
    nearest layout that sets them, so a root-level `canonical: "/"` silently made
    every page that didn't declare its own canonical claim to be the homepage.
    /privacy and /terms did exactly that. The homepage sets its own canonical in
    app/page.tsx; everything else gets one from buildMetadata.
  */
  icons: {
    icon: [
      { url: "/brand/favicon.svg", type: "image/svg+xml" },
      { url: "/brand/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/favicon-16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/brand/apple-touch-icon.png" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geist.variable} ${instrumentSerif.variable}`}>
      <body className="min-h-dvh overflow-x-clip bg-background font-sans text-foreground antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
        >
          Skip to content
        </a>
        {/* Site-wide entities: Pradsgaard Labs, the day3 brand, the product and
            the website. Every page carries them, so no single page owns them. */}
        <JsonLd data={siteGraphSchema()} />
        {children}
        {/* Fires signup_click / login_click and tags every outbound app link. */}
        <CtaTracking />
      </body>
      {/* Powers the day3 subscribe popup wherever a SubscribeButton appears.
          Nobody clicks one before the page has loaded, so it waits until then. */}
      <Script src={siteConfig.embedScriptUrl} strategy="lazyOnload" />
      <GoogleAnalytics gaId="G-JJJ6E2LDX8" />
    </html>
  );
}
