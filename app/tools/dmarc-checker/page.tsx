import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, KeyRound, ListChecks, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/marketing/container";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { RelatedLinks } from "@/components/marketing/related-links";
import { DmarcChecker } from "@/components/marketing/dmarc-checker";
import { JsonLd, breadcrumbSchema, faqSchema } from "@/components/seo/json-ld";
import { buildMetadata } from "@/lib/seo";
import { pricingTiers, siteConfig } from "@/lib/site";
import { TOOLS_HUB_PATH, getToolPage, toolSchema } from "@/lib/tools";

const tool = getToolPage("dmarc-checker");

export const metadata: Metadata = buildMetadata({
  title: tool.metaTitle,
  description: tool.metaDescription,
  path: tool.path,
  ogEyebrow: "Free tool",
  ogTitle: "Check SPF, DKIM and DMARC, and get the fix",
  keywords: tool.keywords,
});

const GOOGLE_SENDER_GUIDELINES = "https://support.google.com/a/answer/81126";
const YAHOO_SENDER_GUIDELINES = "https://senders.yahooinc.com/best-practices/";

const records = [
  {
    icon: ListChecks,
    title: "SPF",
    body: "A TXT record on your domain listing the servers allowed to send as it. One record per name, at most 10 DNS lookups, ending in ~all or -all.",
  },
  {
    icon: KeyRound,
    title: "DKIM",
    body: "A public key at <selector>._domainkey.yourdomain. Your provider signs each email with the private half, so receivers can tell it wasn't altered or forged.",
  },
  {
    icon: ShieldCheck,
    title: "DMARC",
    body: "A TXT record at _dmarc.yourdomain telling receivers what to do when SPF and DKIM both fail to match your From address, and where to send reports.",
  },
];

const faqs = [
  {
    q: "How do I check my DMARC record?",
    a: "Enter your domain in the checker above. It looks up the TXT record at _dmarc.yourdomain.com, reads the policy, the report address and the percentage, and tells you what to change. From a terminal, dig TXT _dmarc.example.com or nslookup -type=TXT _dmarc.example.com prints the raw record.",
  },
  {
    q: "What should my DMARC policy be?",
    a: "Start at p=none with a rua= report address, so you see who sends as your domain without risking your own mail. Read the reports for two to four weeks, until every service that sends for you passes SPF or DKIM in alignment. Then move to p=quarantine, and to p=reject once quarantine has run clean. p=none is enough to meet the Gmail and Yahoo rules, but it doesn't stop anyone faking your domain.",
  },
  {
    q: "Why does SPF fail with too many lookups?",
    a: "SPF allows at most 10 DNS lookups per check. Every include, a, mx, ptr, exists and redirect costs one, and so does every one of those inside an include, so three or four providers can use up the budget. Past 10, receivers return a permanent error and SPF fails for every email, not just some. Remove includes for tools you've stopped using, and put each sending service on its own subdomain so it gets its own record and its own 10.",
  },
  {
    q: "Do I need SPF, DKIM and DMARC?",
    a: "If you send to Gmail or Yahoo, in practice yes. Since February 2024 every sender needs SPF or DKIM, and anyone sending 5,000 or more emails a day to Gmail needs both, plus a DMARC record (p=none is enough) and a From domain that aligns with one of them. Smaller senders without all three land in spam more often.",
  },
  {
    q: "Why can't the checker find my DKIM record?",
    a: "DKIM keys live under a selector, a name your provider picks, and DNS has no way to list them. The checker tries the common ones (google, selector1, k1, s1 and so on). If yours is different, open the headers of an email you sent, find the DKIM-Signature line, and enter the value after s= as the selector.",
  },
  {
    q: "My provider says SPF passes, but the checker says it's missing. Who is right?",
    a: "Possibly both. SPF is checked against the bounce address (the Return-Path), not the From address. Many providers, Amazon SES with a custom MAIL FROM domain among them, put the bounce address on a subdomain such as send.example.com, and the SPF record lives there. Enter that subdomain to check it. The main domain still needs its own SPF record if you send from it directly, through Google Workspace or Microsoft 365 for example.",
  },
  {
    q: "Do you store the domains I check?",
    a: "No. There is no account and nothing is saved to a database. Each answer is cached for five minutes, so a link to a result loads quickly for everyone who opens it.",
  },
];

export default function DmarcCheckerPage() {
  return (
    <>
      <JsonLd data={toolSchema(tool)} />
      <JsonLd data={faqSchema(faqs)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Tools", path: TOOLS_HUB_PATH },
          { name: tool.name, path: tool.path },
        ])}
      />

      <SiteHeader />

      <main id="main">
        <section className="border-b border-border bg-oat/30">
          <Container className="py-16 text-center sm:py-20">
            <p className="text-sm font-medium uppercase tracking-wider text-caramel">
              Free tool
            </p>
            <h1 className="mx-auto mt-3 max-w-3xl font-display text-4xl leading-tight text-foreground sm:text-5xl">
              SPF, DKIM and DMARC checker
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-foreground">
              Enter the domain you send email from. You get its SPF, DKIM, DMARC
              and MX records, what is wrong with each in plain words, and the
              exact DNS record that fixes it. It also checks the Gmail and Yahoo
              bulk sender rules.
            </p>
            <p className="mx-auto mt-4 max-w-2xl leading-relaxed text-muted-foreground">
              Free, no signup. Nothing is sent; it only reads public DNS.
            </p>
          </Container>
        </section>

        <section>
          <Container className="py-12 sm:py-16">
            <DmarcChecker />
          </Container>
        </section>

        <section className="border-t border-border bg-oat/30">
          <Container className="py-16 sm:py-20">
            <h2 className="text-center font-display text-3xl text-foreground sm:text-4xl">
              Three records, three jobs
            </h2>
            <div className="mt-12 grid gap-6 sm:grid-cols-3">
              {records.map((record) => (
                <div key={record.title} className="rounded-xl border border-border bg-card p-6">
                  <record.icon className="size-5 text-caramel" aria-hidden />
                  <h3 className="mt-4 font-medium text-foreground">{record.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {record.body}
                  </p>
                </div>
              ))}
            </div>
            <p className="mx-auto mt-8 max-w-2xl text-center text-sm leading-relaxed text-muted-foreground">
              The longer version, with how alignment works and what each tag
              means, is in{" "}
              <Link
                href="/blog/spf-dkim-dmarc-explained"
                className="underline underline-offset-2 hover:text-foreground"
              >
                SPF, DKIM and DMARC explained
              </Link>
              .
            </p>
          </Container>
        </section>

        <section className="border-t border-border">
          <Container className="py-16 sm:py-20">
            <div className="mx-auto max-w-3xl">
              <h2 className="font-display text-3xl text-foreground sm:text-4xl">
                The Gmail and Yahoo bulk sender requirements
              </h2>
              <p className="mt-6 leading-relaxed text-muted-foreground">
                Since February 2024, Gmail and Yahoo hold senders to written
                rules. Gmail counts you as a bulk sender once you send 5,000 or
                more emails a day to Gmail addresses, and you stay one.
              </p>
              <ul className="mt-6 space-y-3 text-muted-foreground">
                <li className="leading-relaxed">
                  <span className="font-medium text-foreground">Every sender:</span>{" "}
                  SPF or DKIM on the sending domain, valid forward and reverse
                  DNS on the sending servers, TLS, and a spam rate under 0.3%.
                </li>
                <li className="leading-relaxed">
                  <span className="font-medium text-foreground">Bulk senders, on top:</span>{" "}
                  both SPF and DKIM, a DMARC record with at least p=none, a From
                  domain that aligns with the SPF or the DKIM domain, and
                  one-click unsubscribe on marketing mail, honoured within two
                  days.
                </li>
              </ul>
              <p className="mt-6 leading-relaxed text-muted-foreground">
                The checker reads the parts that live in DNS. Alignment depends
                on which domain your provider signs with, so it shows up in the
                headers of a sent email rather than in DNS. The full rules are on{" "}
                <a
                  href={GOOGLE_SENDER_GUIDELINES}
                  rel="nofollow noopener"
                  className="underline underline-offset-2 hover:text-foreground"
                >
                  Google&apos;s sender guidelines
                </a>{" "}
                and{" "}
                <a
                  href={YAHOO_SENDER_GUIDELINES}
                  rel="nofollow noopener"
                  className="underline underline-offset-2 hover:text-foreground"
                >
                  Yahoo&apos;s best practices
                </a>
                .
              </p>
            </div>
          </Container>
        </section>

        <section className="border-t border-border bg-oat/30">
          <Container className="py-16 sm:py-20">
            <div className="mx-auto max-w-3xl">
              <h2 className="font-display text-2xl text-foreground sm:text-3xl">
                What the checker looks up
              </h2>
              <ul className="mt-6 space-y-3 text-sm leading-relaxed text-muted-foreground">
                <li>
                  TXT on your domain, for SPF, then the SPF record of every
                  include, to count lookups the way a receiver does.
                </li>
                <li>
                  TXT on _dmarc.yourdomain. A subdomain without a record of its
                  own falls back to the parent domain&apos;s, as receivers do.
                </li>
                <li>
                  TXT on &lt;selector&gt;._domainkey.yourdomain for the selector
                  you give and about a dozen common ones. Not finding a key on
                  the common selectors is a prompt to enter yours, not proof
                  that DKIM is missing.
                </li>
                <li>
                  MX on your domain, to see whether it can receive replies and
                  bounce reports.
                </li>
                <li>
                  Nothing else. No email is sent, and the domain isn&apos;t
                  saved.
                </li>
              </ul>
            </div>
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

        <section className="border-t border-border bg-oat/30">
          <Container className="py-16 text-center sm:py-20">
            <h2 className="mx-auto max-w-2xl font-display text-3xl text-foreground sm:text-4xl">
              Rather not write DNS records by hand?
            </h2>
            <p className="mx-auto mt-4 max-w-2xl leading-relaxed text-muted-foreground">
              Add your domain to day3 and it gives you the DKIM, SPF and DMARC
              records to copy and shows when each one passes. Plans start at{" "}
              {pricingTiers[0].price}/mo, billed by emails sent, with unlimited
              subscribers.
            </p>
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
                render={<Link href="/deliverability" />}
              >
                How day3 handles deliverability
              </Button>
            </div>
          </Container>
        </section>

        <RelatedLinks
          refs={[
            "blog:spf-dkim-dmarc-explained",
            "blog:why-email-goes-to-spam",
            "page:/deliverability",
            "page:/tools/subject-line-checker",
            "page:/migrate",
            "blog:transactional-and-marketing-one-domain",
          ]}
          path={tool.path}
          heading="Keep reading"
          className="border-t border-border"
        />
      </main>
      <SiteFooter />
    </>
  );
}
