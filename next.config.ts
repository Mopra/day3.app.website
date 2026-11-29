import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    // Inline the stylesheet into the HTML. A separate render-blocking request
    // cost a round trip before first paint, which PageSpeed's mobile run
    // measured at about 340 ms and which dragged Speed Index down with it.
    inlineCss: true,
  },
  async headers() {
    return [
      // The embeddable calculators exist to be iframed on other people's
      // sites, so /embed/* is frameable from anywhere.
      {
        source: "/embed/:path*",
        headers: [{ key: "Content-Security-Policy", value: "frame-ancestors *" }],
      },
      // Everything else refuses to be framed by another origin. The negative
      // lookahead keeps the two rules from ever applying to the same path.
      {
        source: "/:path((?!embed/|embed$).*)",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // Deliverability lives at the top-level /deliverability page. The old
      // templated feature page was a duplicate, so send its link equity there.
      {
        source: "/features/deliverability",
        destination: "/deliverability",
        permanent: true,
      },
      // ConvertKit renamed itself Kit, and search is following. The page moved to
      // /compare/kit-alternative; this keeps the old URL's links and rankings.
      {
        source: "/compare/convertkit-alternative",
        destination: "/compare/kit-alternative",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
