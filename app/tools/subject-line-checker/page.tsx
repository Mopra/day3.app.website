import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/marketing/container";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { RelatedLinks } from "@/components/marketing/related-links";
import { SubjectLineChecker } from "@/components/marketing/subject-line-checker";
import { JsonLd, breadcrumbSchema, faqSchema } from "@/components/seo/json-ld";
import { buildMetadata } from "@/lib/seo";
import { pricingTiers, siteConfig } from "@/lib/site";
import { DESKTOP_SUBJECT_CHARS, MOBILE_SUBJECT_CHARS } from "@/lib/subject-line";
import { TOOLS_HUB_PATH, getToolPage, toolSchema } from "@/lib/tools";

const tool = getToolPage("subject-line-checker");

export const metadata: Metadata = buildMetadata({
  title: tool.metaTitle,
  description: tool.metaDescription,
  path: tool.path,
  ogEyebrow: "Free tool",
  ogTitle: "Check a subject line before you hit send",
  keywords: tool.keywords,
});

const rules = [
  {
    rule: "Length",
    pass: `Up to ${MOBILE_SUBJECT_CHARS} characters`,
    why: `Phones cut subjects off at about 35 to 40 characters and desktop inboxes at about ${DESKTOP_SUBJECT_CHARS}. Past that, the end is invisible, so the words that matter go first.`,
  },
  {
    rule: "Preview text",
    pass: "Set, 40 to 140 characters, not a repeat",
    why: "Without it the inbox shows the first words of your email, often “View in browser”. It is the second line people read before deciding.",
  },
  {
    rule: "Capitals",
    pass: "At most one shouted word",
    why: "A mostly capitalised subject reads as shouting and is scored down by spam filters. Acronyms like API or GDPR don't count.",
  },
  {
    rule: "Punctuation",
    pass: "One ! at most, no !!! or $$$",
    why: "Stacked exclamation marks and currency symbols are among the oldest spam signals there are.",
  },
  {
    rule: "Emoji",
    pass: "None or one",
    why: "One can help a subject stand out. Several reads as promotional, and some clients still show boxes.",
  },
  {
    rule: "Re: and Fwd:",
    pass: "Only on real replies",
    why: "Faking a reply misleads the reader, and deceptive subject lines break anti-spam law. day3's own send review flags it.",
  },
  {
    rule: "Trigger phrases",
    pass: "None of the listed phrases",
    why: "Urgency, prize wording, get-rich claims, account warnings and hard-sell lines, mostly from the same rules day3 runs on every send.",
  },
];

const faqs = [
  {
    q: "How long should an email subject line be?",
    a: `Short enough that the point survives on a phone. Phone inboxes show about 35 to 40 characters of a subject and desktop inboxes about ${DESKTOP_SUBJECT_CHARS}. Under ${MOBILE_SUBJECT_CHARS} characters, nothing is cut anywhere. Longer is fine if the first few words carry the message, because those are all many readers will see.`,
  },
  {
    q: "Do spam trigger words still matter?",
    a: "Less than they used to. Gmail and Outlook decide mostly on your sending reputation, authentication and whether people open or report your mail. One “free” won't sink a newsletter. A subject full of urgency, prize wording and !!! still looks like spam to filters and to people, and people marking you as spam is what really hurts.",
  },
  {
    q: "What is preview text, and do I need it?",
    a: "Preview text, or the preheader, is the line an inbox shows after the subject. If you don't set it, the inbox takes the first words of your email, which is often “View in browser” or an image's alt text. Set it, keep it to 40 to 140 characters, and use it to add a second reason to open rather than repeating the subject.",
  },
  {
    q: "Are emoji in subject lines bad for deliverability?",
    a: "One emoji is fine and can help a subject stand out. Several in a row reads as promotional to readers, and some older clients and corporate filters show them as empty boxes. If the subject works without the emoji, it will work with one.",
  },
  {
    q: "Does this tool predict my open rate?",
    a: "No, and nothing honestly can from a subject line alone. Opens depend on who you are to the reader, when you send and what you sent last time, and Apple Mail's privacy protection makes open rates unreliable anyway. The checker tells you what will be cut off, what reads as spam, and why, and leaves the judgement to you.",
  },
  {
    q: "Is my subject line sent anywhere?",
    a: "No. The checks run in your browser as you type. Nothing is sent to a server or saved.",
  },
];

export default function SubjectLineCheckerPage() {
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
              Email subject line checker
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-foreground">
              Paste a subject line and its preview text. You see where phones
              and desktop inboxes cut it off, and a plain verdict on length,
              capitals, punctuation, emoji and spam-trigger phrases.
            </p>
            <p className="mx-auto mt-4 max-w-2xl leading-relaxed text-muted-foreground">
              No open-rate score, because no one can honestly predict that.
              Runs in your browser; nothing is sent.
            </p>
          </Container>
        </section>

        <section>
          <Container className="py-12 sm:py-16">
            <SubjectLineChecker />
          </Container>
        </section>

        <section className="border-t border-border bg-oat/30">
          <Container className="py-16 sm:py-20">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="font-display text-3xl text-foreground sm:text-4xl">
                What the checker looks at
              </h2>
              <p className="mt-4 text-muted-foreground">
                Seven rules, each with the line it draws and the reason.
              </p>
            </div>
            <div className="mx-auto mt-12 max-w-4xl overflow-x-auto rounded-xl border border-border bg-card">
              <table className="w-full min-w-[36rem] text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-secondary/30">
                    <th scope="col" className="p-4 font-medium text-muted-foreground">Rule</th>
                    <th scope="col" className="p-4 font-medium text-muted-foreground">Passes when</th>
                    <th scope="col" className="p-4 font-medium text-muted-foreground">Why</th>
                  </tr>
                </thead>
                <tbody>
                  {rules.map((row) => (
                    <tr key={row.rule} className="border-b border-border last:border-0">
                      <th scope="row" className="p-4 align-top font-medium text-foreground">
                        {row.rule}
                      </th>
                      <td className="p-4 align-top text-foreground">{row.pass}</td>
                      <td className="p-4 align-top leading-relaxed text-muted-foreground">{row.why}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mx-auto mt-6 max-w-2xl text-center text-sm leading-relaxed text-muted-foreground">
              A clean subject won&apos;t save mail from a domain without SPF,
              DKIM and DMARC. Check yours with the{" "}
              <Link
                href="/tools/dmarc-checker"
                className="underline underline-offset-2 hover:text-foreground"
              >
                SPF, DKIM and DMARC checker
              </Link>
              .
            </p>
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
              day3 reviews every send before it goes out.
            </h2>
            <p className="mx-auto mt-4 max-w-2xl leading-relaxed text-muted-foreground">
              Most of the phrase rules above come from that review. When it flags
              something, it tells you what to fix in plain words. Plans start at{" "}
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
                render={<Link href="/features/campaigns" />}
              >
                See the campaign editor
              </Button>
            </div>
          </Container>
        </section>

        <RelatedLinks
          refs={[
            "blog:why-email-goes-to-spam",
            "page:/tools/dmarc-checker",
            "feature:campaigns",
            "page:/deliverability",
            "blog:one-click-unsubscribe-rfc-8058",
            "page:/tools",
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
