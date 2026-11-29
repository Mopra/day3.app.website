import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Container } from "@/components/marketing/container";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { RelatedLinks } from "@/components/marketing/related-links";
import { JsonLd, breadcrumbSchema, faqSchema } from "@/components/seo/json-ld";
import { buildMetadata } from "@/lib/seo";
import { TOOLS_HUB_PATH, toolPages } from "@/lib/tools";

/**
 * /tools: the hub for day3's free tools. Lists every tool from the registry in
 * src/lib/tools.ts, plus the pricing calculators, which have a hub of their own.
 */

export const metadata: Metadata = buildMetadata({
  title: "Free email tools: DMARC checker, subject line checker",
  description:
    "Free tools for anyone sending email: check a domain's SPF, DKIM and DMARC records with the exact fix, test a subject line before you send, and price your list on the tools you know.",
  path: TOOLS_HUB_PATH,
  ogEyebrow: "Free tools",
  ogTitle: "Free tools for people who send email",
  keywords: [
    "free email tools",
    "email deliverability tools",
    "dmarc checker",
    "subject line checker",
    "email pricing calculator",
  ],
});

const entries = [
  ...toolPages.map((tool) => ({
    href: tool.path,
    label: tool.linkLabel,
    description: tool.linkDescription,
  })),
  {
    href: "/pricing-calculators",
    label: "Email pricing calculators",
    description:
      "What your list costs on Mailchimp, Kit, MailerLite, beehiiv and Resend, from their own dated pricing pages, against paying per send.",
  },
];

const faqs = [
  {
    q: "Are these tools free?",
    a: "Yes. No signup, no email address, no limit beyond a speed bump against scripts. They exist because people who are about to send email search for them, and some of those people need an email tool.",
  },
  {
    q: "Do the tools save what I enter?",
    a: "No. The subject line checker runs entirely in your browser. The DMARC checker reads public DNS on our server and caches the answer for five minutes, but nothing is saved to a database or tied to you.",
  },
];

export default function ToolsPage() {
  return (
    <>
      <JsonLd data={faqSchema(faqs)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Tools", path: TOOLS_HUB_PATH },
        ])}
      />

      <SiteHeader />

      <main id="main">
        <section className="border-b border-border bg-oat/30">
          <Container className="py-16 text-center sm:py-20">
            <p className="text-sm font-medium uppercase tracking-wider text-caramel">
              Free tools
            </p>
            <h1 className="mx-auto mt-3 max-w-3xl font-display text-4xl leading-tight text-foreground sm:text-5xl">
              Free tools for people who send email
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-foreground">
              Check that a domain&apos;s SPF, DKIM and DMARC records are right and
              get the exact fix, test a subject line before you send it, and
              price your list on the tools you already know. All free, no
              signup.
            </p>
          </Container>
        </section>

        <section>
          <Container className="py-16 sm:py-20">
            <ul className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {entries.map((entry) => (
                <li key={entry.href} className="flex bg-card">
                  <Link
                    href={entry.href}
                    className="group flex h-full w-full flex-col p-6 transition-colors duration-200 hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <span className="font-medium text-foreground">{entry.label}</span>
                    <span className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                      {entry.description}
                    </span>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-caramel">
                      Open the tool
                      <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Container>
        </section>

        <section className="border-t border-border bg-oat/30">
          <Container className="py-16 sm:py-20">
            <div className="mx-auto max-w-3xl">
              <h2 className="font-display text-3xl text-foreground sm:text-4xl">
                Questions
              </h2>
              <dl className="mt-10 divide-y divide-border border-t border-border">
                {faqs.map((faq) => (
                  <div
                    key={faq.q}
                    className="grid gap-2 py-6 sm:grid-cols-[1fr_1.4fr] sm:gap-8"
                  >
                    <dt className="font-medium text-foreground">{faq.q}</dt>
                    <dd className="text-muted-foreground">{faq.a}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Container>
        </section>

        <RelatedLinks
          refs={[
            "page:/deliverability",
            "blog:spf-dkim-dmarc-explained",
            "blog:why-email-goes-to-spam",
            "page:/pricing",
          ]}
          path={TOOLS_HUB_PATH}
          heading="Keep reading"
          className="border-t border-border"
        />
      </main>
      <SiteFooter />
    </>
  );
}
