import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProviderCalculator } from "@/components/marketing/provider-calculator";
import { BeehiivCalculator } from "@/components/marketing/beehiiv-calculator";
import { ResendCalculator } from "@/components/marketing/resend-calculator";
import { siteUrl } from "@/lib/seo";
import {
  calculatorPages,
  type CalculatorKey,
  type CalculatorPage,
} from "@/lib/calculator-pages";

/**
 * /embed/<tool>: one pricing calculator and nothing else, for other sites to
 * iframe. No header, no footer, noindex (the calculator page is the one that
 * should rank), and frameable from anywhere through the /embed/:path* header
 * rule in next.config.ts; every other route refuses framing.
 *
 * The competitor's check date stays visible under the widget, because a
 * competitor price never appears without it. The credit links to the full
 * calculator page as a normal, followable link.
 */

type PageProps = {
  params: Promise<{ tool: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return calculatorPages.map((page) => ({ tool: page.key }));
}

function pageFor(tool: string): CalculatorPage | undefined {
  return calculatorPages.find((page) => page.key === tool);
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { tool } = await params;
  const page = pageFor(tool);
  if (!page) return {};
  return {
    title: page.linkLabel,
    description: page.linkDescription,
    robots: { index: false, follow: true },
  };
}

function Widget({ tool }: { tool: CalculatorKey }) {
  switch (tool) {
    case "beehiiv":
      return <BeehiivCalculator embedded />;
    case "resend":
      return <ResendCalculator embedded />;
    case "mailchimp":
    case "kit":
    case "mailerlite":
      return <ProviderCalculator provider={tool} embedded />;
  }
}

export default async function EmbedCalculatorPage({ params }: PageProps) {
  const { tool } = await params;
  const page = pageFor(tool);
  if (!page) notFound();

  const pageUrl = new URL(page.path, siteUrl).toString();

  return (
    <main id="main" className="px-2 py-3 sm:px-3">
      <Widget tool={page.key} />
      <p className="mx-auto mt-3 max-w-4xl text-center text-xs leading-relaxed text-muted-foreground">
        {page.tool}&apos;s prices read from{" "}
        <a
          href={page.pricingUrl}
          target="_blank"
          rel="nofollow noopener"
          className="underline underline-offset-2 hover:text-foreground"
        >
          their pricing page
        </a>{" "}
        on {page.verifiedOn}.{" "}
        <a
          href={pageUrl}
          target="_blank"
          rel="noopener"
          className="font-medium text-foreground underline underline-offset-2 hover:text-caramel"
        >
          Calculator by day3
        </a>
      </p>
    </main>
  );
}
