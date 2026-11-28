import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/marketing/container";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { RelatedLinks } from "@/components/marketing/related-links";
import { JsonLd, breadcrumbSchema, faqSchema } from "@/components/seo/json-ld";
import { buildMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site";
import { formatCount } from "@/lib/resend-comparison";
import {
  calculatorPages,
  day3PriceText,
  toolPriceText,
} from "@/lib/calculator-pages";

/**
 * /pricing-calculators: the hub for the five calculators.
 *
 * Answer first: one list size, mailed weekly, priced on every tool, each figure
 * beside the date it was read. The figures come from the calculator registry,
 * so the hub can never disagree with a calculator.
 */

// Not exported: a page module may only export Next's own fields.
const PATH = "/pricing-calculators";

/** One list everyone can picture: 10,000 people, mailed weekly. */
const LIST = 10_000;
const EMAILS = LIST * 4;

const rows = calculatorPages.map((page) => ({
  page,
  quote: page.quote(LIST, 4),
}));

/*
  Free plans are left out of "cheapest": a $0 headline hides the limit that
  comes with it (Kit Free, for one, leaves out sequences and automations). They
  still show in the table, labelled as free plans.
*/
const isFree = (r: (typeof rows)[number]) => r.quote.priceUsd === 0;
const free = rows.filter(isFree);
const priced = rows.filter((r) => r.quote.priceUsd !== null && !isFree(r));
const cheapest = priced.reduce((a, b) => (b.quote.priceUsd! < a.quote.priceUsd! ? b : a));
const dearest = priced.reduce((a, b) => (b.quote.priceUsd! > a.quote.priceUsd! ? b : a));

const freeNote = free
  .map(
    (r) =>
      ` ${r.page.tool} ${r.quote.plan} also holds the list for $0 (checked ${r.page.verifiedOn}), with limits its calculator spells out.`,
  )
  .join("");

const answer = `A ${formatCount(LIST)}-subscriber list mailed weekly is ${formatCount(EMAILS)} emails a month, which is ${day3PriceText(EMAILS)}/mo billed per send. On the paid plans below it runs from ${toolPriceText(cheapest.quote)}/mo on ${cheapest.page.tool} ${cheapest.quote.plan} to ${toolPriceText(dearest.quote)}/mo on ${dearest.page.tool} ${dearest.quote.plan}, each read off their own pricing page on the date shown.${freeNote}`;

export const metadata: Metadata = buildMetadata({
  title: "Email pricing calculators: Mailchimp, Kit, MailerLite",
  description: `What 1,000 to 100,000 subscribers cost on Mailchimp, Kit, MailerLite, beehiiv and Resend, from their own dated pricing pages, against paying ${day3PriceText(EMAILS)}/mo per send for a weekly 10k list.`,
  path: PATH,
  ogEyebrow: "Pricing calculators",
  ogTitle: "What your list costs on the email tools you know",
  keywords: [
    "email marketing pricing calculator",
    "email marketing cost calculator",
    "newsletter cost calculator",
    "pay per send vs pay per subscriber",
    "cheapest email marketing for 10000 subscribers",
  ],
});

const faqs = [
  {
    q: `Which email tool is cheapest for ${formatCount(LIST)} subscribers?`,
    a: `It depends on how often you mail them. Mailed weekly, ${formatCount(LIST)} subscribers is ${formatCount(EMAILS)} emails, ${day3PriceText(EMAILS)}/mo billed per send. Of the other tools' paid plans, the cheapest was ${cheapest.page.tool} ${cheapest.quote.plan}, ${toolPriceText(cheapest.quote)}/mo on ${cheapest.page.verifiedOn}.${freeNote} Each calculator below shows the full picture for its tool, including where it wins.`,
  },
  {
    q: "Is paying per email send better than paying per subscriber?",
    a: "For most lists, yes. Paying per subscriber charges for every address every month, mailed or not. Paying per send charges only for the emails that go out, so it stays cheaper until each subscriber is getting an email close to every day. The exceptions are a large list mailed close to daily, and a list small enough to fit a free plan's limits. Each calculator works out where that line falls for its tool.",
  },
  {
    q: "Are these competitor prices up to date?",
    a: "Each was read off the competitor's own pricing page on the date printed beside it, and is re-checked by hand. Prices change without notice, so check the source before you quote a figure anywhere that matters. Every calculator links to the page it read.",
  },
  {
    q: "Why does day3 publish other tools' prices?",
    a: "Because the question people ask is what their own list will cost, and that needs real numbers. Elsewhere on this site we describe other tools by their pricing model only. The calculators are the exception, and only because each one shows its date and source.",
  },
];

export default function PricingCalculatorsPage() {
  return (
    <>
      <JsonLd data={faqSchema(faqs)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Pricing", path: "/pricing" },
          { name: "Pricing calculators", path: PATH },
        ])}
      />

      <SiteHeader />

      <main id="main">
        <section className="border-b border-border bg-oat/30">
          <Container className="py-16 text-center sm:py-20">
            <p className="text-sm font-medium uppercase tracking-wider text-caramel">
              Pricing calculators
            </p>
            <h1 className="mx-auto mt-3 max-w-3xl font-display text-4xl leading-tight text-foreground sm:text-5xl">
              Email pricing calculators for Mailchimp, Kit, MailerLite, beehiiv and Resend
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-foreground">
              {answer}
            </p>
            <p className="mx-auto mt-4 max-w-2xl leading-relaxed text-muted-foreground">
              Most email tools bill by how many people are on the list. day3
              bills by how many emails you send. Pick the tool you use now and
              price your own list both ways.
            </p>
          </Container>
        </section>

        <section>
          <Container className="py-16 sm:py-20">
            <div className="mx-auto max-w-4xl overflow-x-auto rounded-xl border border-border bg-card">
              <table className="w-full min-w-[36rem] text-left text-sm">
                <caption className="sr-only">
                  What {formatCount(LIST)} subscribers mailed weekly cost on each tool
                </caption>
                <thead>
                  <tr className="border-b border-border bg-secondary/30">
                    <th scope="col" className="p-4 font-medium text-muted-foreground">Tool</th>
                    <th scope="col" className="p-4 font-medium text-muted-foreground">
                      {formatCount(LIST)} subscribers, weekly
                    </th>
                    <th scope="col" className="p-4 font-medium text-muted-foreground">Prices checked</th>
                    <th scope="col" className="p-4 font-medium text-muted-foreground">Calculator</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ page, quote }) => (
                    <tr key={page.key} className="border-b border-border">
                      <th scope="row" className="p-4 font-medium text-foreground">
                        {page.longName}
                      </th>
                      <td className="p-4 tabular-nums text-foreground">
                        {quote.priceUsd === null ? "Custom" : `${toolPriceText(quote)}/mo`}
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {quote.priceUsd === 0
                            ? `${quote.plan} plan, with limits (see calculator)`
                            : `${quote.plan}, ${page.basis}`}
                        </span>
                      </td>
                      <td className="p-4 tabular-nums text-muted-foreground">
                        {page.verifiedOn}
                      </td>
                      <td className="p-4">
                        <Link
                          href={page.path}
                          className="inline-flex items-center gap-1.5 font-medium text-foreground underline-offset-4 hover:underline"
                        >
                          {page.linkLabel}
                          <ArrowRight className="size-3.5 text-caramel" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <th scope="row" className="p-4 font-medium text-foreground">
                      day3
                    </th>
                    <td className="p-4 tabular-nums font-medium text-caramel">
                      {day3PriceText(EMAILS)}/mo
                      <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                        {formatCount(EMAILS)} emails, subscribers unlimited
                      </span>
                    </td>
                    <td className="p-4 text-muted-foreground">Live</td>
                    <td className="p-4">
                      <Link
                        href="/pricing/for/10000-subscribers"
                        className="inline-flex items-center gap-1.5 font-medium text-foreground underline-offset-4 hover:underline"
                      >
                        Every cadence for 10,000
                        <ArrowRight className="size-3.5 text-caramel" />
                      </Link>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="mx-auto mt-4 max-w-4xl text-xs leading-relaxed text-muted-foreground">
              The cheapest published plan that holds the list, on the price
              basis each calculator opens with. A free plan, where it fits,
              comes with limits the calculator spells out. Weekly counts as four
              sends a month.
            </p>
          </Container>
        </section>

        <section className="border-t border-border bg-oat/30">
          <Container className="py-16 sm:py-20">
            <h2 className="font-display text-3xl text-foreground sm:text-4xl">
              Pick your tool
            </h2>
            <ul className="mt-10 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {calculatorPages.map((page) => (
                <li key={page.key} className="flex bg-card">
                  <Link
                    href={page.path}
                    className="group flex h-full w-full flex-col p-6 transition-colors duration-200 hover:bg-secondary/40"
                  >
                    <span className="font-medium text-foreground">{page.linkLabel}</span>
                    <span className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                      {page.linkDescription}
                    </span>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-caramel">
                      Open the calculator
                      <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Container>
        </section>

        <section className="border-t border-border">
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
          refs={["page:/pricing", "page:/pricing/for", "page:/how-it-works", "page:/compare"]}
          path={PATH}
          heading="Keep reading"
          className="border-t border-border bg-oat/30"
        />

        <section className="border-t border-border">
          <Container className="py-16 text-center sm:py-20">
            <h2 className="font-display text-3xl text-foreground sm:text-4xl">
              Unlimited subscribers. Pay for the sends.
            </h2>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button
                size="lg"
                className="w-full sm:w-auto"
                render={<a href={siteConfig.signupUrl} />}
              >
                Get started
                <ArrowRight className="size-4" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="w-full sm:w-auto"
                render={<Link href="/pricing" />}
              >
                See pricing
              </Button>
            </div>
          </Container>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
