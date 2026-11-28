import * as React from "react";
import Link from "next/link";

import { Container } from "@/components/marketing/container";
import {
  JsonLd,
  breadcrumbSchema,
  faqSchema,
  webApplicationSchema,
} from "@/components/seo/json-ld";
import { formatCount, formatUsd } from "@/lib/resend-comparison";
import { slugFor } from "@/lib/pricing-for-content";
import {
  calculatorPages,
  costRows,
  toolPriceText,
  type CalculatorKey,
  type CalculatorPage,
} from "@/lib/calculator-pages";
import { cn } from "@/lib/utils";

/**
 * The sections every pricing calculator page shares, whichever calculator
 * component it renders: the structured data, the answer under the H1, the cost
 * table by list size, and how the competitor's pricing works. Also the strip
 * other pages use to link into the calculators.
 *
 * Every competitor figure here comes from the calculator registry and is shown
 * with the date it was read. Every day3 figure comes off the ladder.
 */

/** WebApplication, FAQPage and breadcrumb JSON-LD for one calculator page. */
export function CalculatorJsonLd({
  page,
  faqs,
}: {
  page: CalculatorPage;
  faqs: { q: string; a: string }[];
}) {
  return (
    <>
      <JsonLd
        data={webApplicationSchema({
          name: page.linkLabel,
          description: page.metaDescription,
          path: page.path,
          dateModified: page.updated,
          about: page.tool,
        })}
      />
      <JsonLd data={faqSchema(faqs)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Pricing", path: "/pricing" },
          { name: page.linkLabel, path: page.path },
        ])}
      />
    </>
  );
}

/**
 * The hero: eyebrow, H1, then the answer before anything about day3. The
 * answer sentence carries its own verified-on date.
 */
export function CalculatorHero({
  page,
  note,
  lede,
}: {
  page: CalculatorPage;
  /** One sentence after the answer: when the competitor comes out cheaper. */
  note?: React.ReactNode;
  lede: React.ReactNode;
}) {
  return (
    <section className="border-b border-border bg-oat/30">
      <Container className="py-16 text-center sm:py-20">
        <p className="text-sm font-medium uppercase tracking-wider text-caramel">
          {page.tool} pricing calculator
        </p>
        <h1 className="mx-auto mt-3 max-w-3xl font-display text-4xl leading-tight text-foreground sm:text-5xl">
          {page.h1}
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-foreground">
          {page.answer}
          {note ? <> {note}</> : null}
        </p>
        <p className="mx-auto mt-4 max-w-2xl leading-relaxed text-muted-foreground">
          {lede}
        </p>
      </Container>
    </section>
  );
}

/**
 * "<tool> cost for N subscribers" at the six list sizes people search for,
 * weekly, beside day3 weekly and monthly. Each size links to its
 * /pricing/for page, which carries every cadence.
 */
export function CostByListSize({
  page,
  caption,
  className,
}: {
  page: CalculatorPage;
  /** What the competitor column includes and leaves out. */
  caption: React.ReactNode;
  className?: string;
}) {
  const rows = costRows(page);
  const unit = `${page.unit}s`;

  return (
    <section className={cn("border-t border-border", className)}>
      <Container className="py-16 sm:py-20">
        <div className="mx-auto max-w-3xl">
          <h2 className="font-display text-3xl text-foreground sm:text-4xl">
            {page.tool} cost for 1,000 to 100,000 {unit}
          </h2>
          <p className="mt-4 leading-relaxed text-muted-foreground">
            The cheapest {page.tool} plan that holds the list, {page.basis}, as
            published on{" "}
            <a
              href={page.pricingUrl}
              rel="nofollow noopener"
              className="underline underline-offset-2 hover:text-foreground"
            >
              their pricing page
            </a>{" "}
            on {page.verifiedOn}. day3&apos;s price is read off{" "}
            <Link
              href="/pricing"
              className="underline underline-offset-2 hover:text-foreground"
            >
              our own ladder
            </Link>
            . Weekly counts as four sends a month.
          </p>
        </div>

        <div className="mx-auto mt-10 max-w-4xl overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <caption className="sr-only">
              {page.tool} cost against day3 by list size, {page.tool} prices
              checked {page.verifiedOn}
            </caption>
            <thead>
              <tr className="border-b border-border bg-secondary/30">
                <th scope="col" className="p-4 font-medium text-muted-foreground">
                  {page.unit === "contact" ? "Contacts" : "Subscribers"}
                </th>
                <th scope="col" className="p-4 font-medium text-muted-foreground">
                  {page.tool}, mailed weekly
                </th>
                <th scope="col" className="p-4 font-medium text-muted-foreground">
                  day3, mailed weekly
                </th>
                <th scope="col" className="p-4 font-medium text-muted-foreground">
                  day3, mailed monthly
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.subscribers} className="border-b border-border last:border-0">
                  <th scope="row" className="p-4 font-medium">
                    <Link
                      href={`/pricing/for/${slugFor(row.subscribers)}`}
                      className="text-foreground underline-offset-4 hover:underline"
                    >
                      {formatCount(row.subscribers)}
                    </Link>
                  </th>
                  <td className="p-4 tabular-nums text-foreground">
                    <span className={row.winner === "tool" ? "font-medium text-caramel" : undefined}>
                      {row.tool.priceUsd === null ? "Custom" : `${toolPriceText(row.tool)}/mo`}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {row.tool.plan}
                      {row.tool.lowerBound ? ", plus overages" : ""}
                    </span>
                  </td>
                  <td className="p-4 tabular-nums text-foreground">
                    <span className={row.winner === "day3" ? "font-medium text-caramel" : undefined}>
                      {row.day3Weekly === null ? "Custom" : `${formatUsd(row.day3Weekly)}/mo`}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {formatCount(row.weeklyEmails)} emails
                    </span>
                  </td>
                  <td className="p-4 tabular-nums text-foreground">
                    {row.day3Monthly === null ? "Custom" : `${formatUsd(row.day3Monthly)}/mo`}
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {formatCount(row.subscribers)} emails
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mx-auto mt-4 max-w-4xl text-xs leading-relaxed text-muted-foreground">
          {caption} The cheaper side at a weekly cadence is highlighted.
        </p>
      </Container>
    </section>
  );
}

/** Tiers, what is counted, and what happens past the limit, in short paragraphs. */
export function HowToolPricingWorks({
  page,
  items,
  className,
}: {
  page: CalculatorPage;
  items: { title: string; body: React.ReactNode }[];
  className?: string;
}) {
  return (
    <section className={cn("border-t border-border", className)}>
      <Container className="py-16 sm:py-20">
        <div className="mx-auto max-w-3xl">
          <h2 className="font-display text-3xl text-foreground sm:text-4xl">
            How {page.longName} pricing works
          </h2>
          <div className="mt-8 space-y-6 text-muted-foreground">
            {items.map((item) => (
              <p key={item.title} className="leading-relaxed">
                <span className="font-medium text-foreground">{item.title}</span>{" "}
                {item.body}
              </p>
            ))}
          </div>
          <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
            As published on {page.tool}&apos;s pricing page on {page.verifiedOn}.
            Prices change; check the source before you rely on them.
          </p>
        </div>
      </Container>
    </section>
  );
}

/**
 * Links into the calculators from another page. With `subscribers`, the
 * anchors read "Mailchimp cost for 10,000 contacts", which is the query.
 */
export function CalculatorLinks({
  heading = "Pricing calculators",
  intro,
  subscribers,
  exclude,
  className,
}: {
  heading?: string;
  intro?: React.ReactNode;
  subscribers?: number;
  exclude?: CalculatorKey;
  className?: string;
}) {
  const pages = calculatorPages.filter((p) => p.key !== exclude);

  return (
    <section className={cn("border-t border-border", className)}>
      <Container className="py-12 sm:py-14">
        <h2 className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
          {heading}
        </h2>
        {intro ? (
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {intro}
          </p>
        ) : null}
        <ul className="mt-4 flex flex-wrap gap-2">
          {pages.map((p) => (
            <li key={p.key}>
              <Link
                href={p.path}
                className="inline-flex rounded-full border border-border bg-card px-3.5 py-1.5 text-sm text-foreground transition-colors hover:border-caramel/50"
              >
                {subscribers
                  ? `${p.tool} cost for ${formatCount(subscribers)} ${p.unit}s`
                  : p.linkLabel}
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
