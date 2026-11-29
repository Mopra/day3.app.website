/**
 * Source of truth for /blog and /blog/<slug>.
 *
 * Why this exists: every other page on this site is a product page, so there was
 * nothing for someone with a question to land on. These six answer the questions
 * that surround the product (authentication, unsubscribe compliance, consent,
 * reputation, migration, pricing models) rather than describing day3. Each one is
 * a subject day3 has to get right internally, which is the only honest reason to
 * publish on it.
 *
 * Accuracy policy, same spirit as the comparison pages: cite standards by number,
 * describe requirements as the mailbox providers state them, and where something
 * is a judgement call rather than a rule, say so. No legal advice. Nothing here
 * should need editing when a competitor changes their pricing page.
 *
 * The one exception is the pricing post, which works its examples out rather
 * than asserting them: day3's side comes off the ladder in site.ts, and the
 * competitor side and crossover come from the same dated Kit snapshot and
 * `crossoverFor` the calculators use, printed beside the date it was read.
 */

import { cheapestTierFor, pricingTiers } from "@/lib/site";
import { formatCount, formatUsd } from "@/lib/resend-comparison";
import { kitModel, KIT_VERIFIED_ON } from "@/lib/kit-comparison";
import { crossoverFor, getCalculatorPage } from "@/lib/calculator-pages";

// ----------------------------------------------- pricing post worked numbers

/** The pricing post's example list. */
const PRICING_LIST = 20_000;

/** day3's monthly price for a send volume, off the ladder. */
const day3Price = (emails: number) => cheapestTierFor(emails).price;

/** Kit Creator for the example list, billed yearly, as the calculator reads it. */
const kitExample = kitModel.cost(PRICING_LIST, 0, "yearly");
const kitExamplePrice = kitExample.priceUsd === null ? "custom" : formatUsd(kitExample.priceUsd);

/** The lowest sends a month at which Kit beats paying per send for the example list. */
const kitCrossover = crossoverFor(getCalculatorPage("kit"), PRICING_LIST).wins;

const crossoverSentence =
  kitCrossover === null
    ? `On Kit's published prices (checked ${KIT_VERIFIED_ON}), paying per send stays cheaper for a ${formatCount(PRICING_LIST)}-subscriber list at every cadence up to daily.`
    : `On Kit's published prices (checked ${KIT_VERIFIED_ON}), paying per send stays cheaper for a ${formatCount(PRICING_LIST)}-subscriber list up to ${kitCrossover - 1} sends a month, and Kit Creator only wins from ${kitCrossover}.`;

/** The weekly example, worked both ways. */
const weeklyExample = `A ${formatCount(PRICING_LIST)}-subscriber list mailed weekly is ${formatCount(PRICING_LIST * 4)} emails a month: ${day3Price(PRICING_LIST * 4)}/mo billed per send on day3, against ${kitExamplePrice}/mo on Kit ${kitExample.plan} billed yearly (Kit prices checked ${KIT_VERIFIED_ON}).`;

/** One list at several cadences, with the cheaper meter worked out against Kit. */
const cadenceRows: [label: string, sendsPerMonth: number][] = [
  ["Every other month", 0.5],
  ["Monthly", 1],
  ["Weekly", 4],
  ["Every weekday", 22],
  ["Daily", 30],
];

function cadenceRow([label, sends]: [string, number]): string[] {
  const emails = PRICING_LIST * sends;
  const day3 = cheapestTierFor(emails).priceUsd;
  const kit = kitExample.priceUsd;
  let better = "Per send";
  if (kit !== null && !kitExample.lowerBound) {
    if (kit < day3) better = "Per subscriber";
    else if (kit === day3) better = "Level";
  }
  return [
    formatCount(PRICING_LIST),
    label,
    formatCount(emails),
    String(sends),
    `${day3Price(emails)}/mo`,
    better,
  ];
}

const firstTier = pricingTiers[0];
const lastTier = pricingTiers[pricingTiers.length - 1];

export type Block =
  | { kind: "p"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "steps"; items: string[] }
  | { kind: "code"; caption?: string; code: string }
  | { kind: "note"; title: string; text: string }
  | {
      kind: "table";
      caption?: string;
      head: string[];
      rows: string[][];
    };

export type Section = {
  heading: string;
  blocks: Block[];
};

export type BlogPost = {
  slug: string;
  /** H1. */
  title: string;
  /** ISO date first published. */
  published: string;
  /** ISO date last substantively changed. Defaults to `published` when equal. */
  updated: string;
  /** Rough read time in minutes, shown in the index. */
  readMinutes: number;
  /** Topic label, used as articleSection and as the index filter chip. */
  topic: string;

  // --- SEO ---
  metaTitle: string;
  metaDescription: string;
  keywords: string[];

  /** Lede under the H1. Also the index card description. */
  summary: string;
  /** The answer up front, for readers and for answer engines that quote it. */
  keyTakeaways: string[];
  sections: Section[];
  faqs: { q: string; a: string }[];
  /** Refs into the internal link mesh. See lib/internal-links.ts. */
  related: string[];
};

export const blogPosts: BlogPost[] = [
  // ---------------------------------------------------------------- 1. auth
  {
    slug: "spf-dkim-dmarc-explained",
    title: "SPF, DKIM and DMARC: the three records that decide whether your email arrives",
    published: "2026-08-12",
    updated: "2026-08-12",
    readMinutes: 9,
    topic: "Deliverability",
    metaTitle: "SPF, DKIM and DMARC explained (with the records)",
    metaDescription:
      "What each of the three authentication records does, why DMARC alignment is the part people miss, and the order to roll them out without blocking your own mail.",
    keywords: [
      "spf dkim dmarc",
      "email authentication",
      "dmarc alignment",
      "set up dkim",
      "dmarc policy p=none",
      "gmail bulk sender requirements",
    ],
    summary:
      "Three DNS records stand between your email and the spam folder. Here is what each one actually proves, why two of them can pass while DMARC still fails, and the order to deploy them in.",
    keyTakeaways: [
      "SPF says which servers may send for your domain. It is checked against the envelope sender, not the From address your reader sees, and it breaks when mail is forwarded.",
      "DKIM cryptographically signs the message, so it survives forwarding. This is the one that matters most.",
      "DMARC ties the other two to the visible From domain through alignment, and tells receivers what to do when they fail. Passing SPF or DKIM is not enough on its own.",
      "Start at p=none with a reporting address, read the reports for a few weeks, then move to quarantine and only then to reject.",
      "Since 2024, Gmail and Yahoo require all three plus one-click unsubscribe from anyone sending roughly 5,000 messages a day or more to their users.",
    ],
    sections: [
      {
        heading: "The problem all three solve",
        blocks: [
          {
            kind: "p",
            text: "SMTP, the protocol carrying your email, has no notion of identity. Any machine on the internet can open a connection and claim to be sending on behalf of your domain, and nothing in the original protocol contradicts it. Every anti-spoofing mechanism in email is a later layer bolted on to fix that, which is why there are three of them rather than one.",
          },
          {
            kind: "p",
            text: "They answer different questions. SPF answers \"was this sent from a machine the domain owner authorised?\" DKIM answers \"was this message signed by someone holding the domain's private key, and has it been altered since?\" DMARC answers \"do the answers to those two questions refer to the same domain the reader sees in the From line, and what should I do if not?\"",
          },
          {
            kind: "p",
            text: "You need all three. Two of them passing while the third fails is the single most common reason a technically correct setup still lands in spam.",
          },
        ],
      },
      {
        heading: "SPF: which servers may send",
        blocks: [
          {
            kind: "p",
            text: "SPF is one TXT record on your domain listing the servers allowed to send mail for it. A receiving server looks it up and checks whether the connecting machine is on the list.",
          },
          {
            kind: "code",
            caption: "A minimal SPF record for a domain using one sending provider",
            code: "example.com.  IN  TXT  \"v=spf1 include:amazonses.com -all\"",
          },
          {
            kind: "p",
            text: "The mechanisms matter. `include:` delegates to another domain's SPF record, which is how you authorise a provider without knowing their IP addresses. The final qualifier is the policy: `-all` means \"anything not listed above is a hard fail\", `~all` means soft fail, and `?all` means neutral, which is close to having no policy at all. Use `-all` once you are confident the list is complete.",
          },
          {
            kind: "p",
            text: "Two limitations catch people out. First, SPF is checked against the envelope sender, the address in the SMTP MAIL FROM command, not the From header your reader sees. Those are frequently different domains, which is exactly the gap DMARC exists to close. Second, SPF breaks on forwarding: when a mailing list or a corporate forward relays your message, the connecting server is now theirs and is not in your record, so SPF fails through no fault of yours.",
          },
          {
            kind: "note",
            title: "The ten-lookup limit",
            text: "SPF evaluation is capped at 10 DNS lookups, and every `include:` costs at least one. Stack up four or five providers and you will silently exceed it, at which point the record returns permerror and effectively stops working. If you send through several services, check your total rather than assuming a valid-looking record is a working one.",
          },
        ],
      },
      {
        heading: "DKIM: the signature that survives forwarding",
        blocks: [
          {
            kind: "p",
            text: "DKIM signs the message with a private key held by the sending system and publishes the matching public key in DNS. The signature covers the body and a named set of headers, so a receiver can verify both that the signer held the key and that nothing signed has been modified in transit.",
          },
          {
            kind: "p",
            text: "The public key lives at a selector-scoped hostname, which is what lets one domain authorise several senders independently:",
          },
          {
            kind: "code",
            caption: "A DKIM public key, published under a selector",
            code: "selector1._domainkey.example.com.  IN  TXT  \"v=DKIM1; k=rsa; p=MIGfMA0GCSq...\"",
          },
          {
            kind: "p",
            text: "The signature itself rides in a DKIM-Signature header on the message, and includes `d=` (the signing domain), `s=` (the selector, telling the receiver which key to fetch) and `bh=` (a hash of the body). The `d=` value is the one that matters for DMARC, and it is also the identity most mailbox providers attach reputation to.",
          },
          {
            kind: "p",
            text: "Because the signature travels with the message rather than depending on the connecting IP, DKIM survives forwarding. That makes it the more robust of the two, and it is the reason a DMARC policy that relies on DKIM alignment causes far fewer false failures than one relying on SPF.",
          },
        ],
      },
      {
        heading: "DMARC: alignment, and what to do on failure",
        blocks: [
          {
            kind: "p",
            text: "DMARC does two jobs. It requires that a passing SPF or DKIM check refer to the same domain as the visible From header, which is called alignment, and it publishes what a receiver should do when neither aligned check passes.",
          },
          {
            kind: "code",
            caption: "A monitoring-only DMARC record, which is where everyone should start",
            code: "_dmarc.example.com.  IN  TXT  \"v=DMARC1; p=none; rua=mailto:dmarc@example.com; pct=100; adkim=r; aspf=r\"",
          },
          {
            kind: "p",
            text: "Alignment is the part people miss. You can have a perfectly valid SPF record that passes and a perfectly valid DKIM signature that verifies, and still fail DMARC, because the domain that passed was your provider's rather than yours. If your envelope sender is `bounces@provider.net` and your DKIM `d=` is `provider.net`, both checks pass and neither aligns with a From address at `example.com`. Nothing is broken; nothing is authenticated either.",
          },
          {
            kind: "p",
            text: "The fix is to have your provider sign with your own domain, which is what a verified sending domain means in practice: their key, published under a selector on your DNS, signing as `d=example.com`. `adkim` and `aspf` control how strict the match must be, with `r` for relaxed, which permits subdomains, and `s` for strict, which does not. Relaxed is the right default.",
          },
          {
            kind: "table",
            caption: "What each DMARC policy tells receivers to do",
            head: ["Policy", "Effect", "When to use it"],
            rows: [
              [
                "p=none",
                "Deliver as normal, but send reports",
                "Always first. It changes nothing about delivery and tells you what is actually sending as you",
              ],
              [
                "p=quarantine",
                "Treat failures as suspicious, usually spam-foldered",
                "Once reports show all your legitimate senders aligning",
              ],
              [
                "p=reject",
                "Refuse failures outright",
                "The end state, once you are confident nothing legitimate fails",
              ],
            ],
          },
          {
            kind: "note",
            title: "Do not start at reject",
            text: "Publishing p=reject before you know what sends as your domain is how companies discover that their invoicing system, their helpdesk and their CRM were all sending unauthenticated mail, by way of it all bouncing at once. Start at none, read the aggregate reports, fix what appears, then tighten.",
          },
        ],
      },
      {
        heading: "The order to do this in",
        blocks: [
          {
            kind: "steps",
            items: [
              "Publish DKIM for every service that sends as your domain, signing with d= set to your domain rather than theirs. This is the single highest-value step.",
              "Publish or fix SPF, listing every sending service, and check you are under the ten-lookup limit.",
              "Publish DMARC at p=none with an rua address, and give it two to four weeks.",
              "Read the aggregate reports. Every source that is legitimate but failing alignment needs fixing at the source, not exempting.",
              "Move to p=quarantine, watch for a couple of weeks, then to p=reject.",
            ],
          },
          {
            kind: "p",
            text: "If you send bulk and transactional mail from the same domain, consider whether bulk should move to a subdomain such as `mail.example.com`. Reputation is scored largely per domain, so isolating the mail most likely to attract complaints protects the mail you cannot afford to have filtered. That is a judgement call rather than a rule, and we have written about the trade-off separately.",
          },
        ],
      },
      {
        heading: "What the mailbox providers now require",
        blocks: [
          {
            kind: "p",
            text: "In February 2024 Gmail and Yahoo turned what had been best practice into an entry requirement for bulk senders, defined as roughly 5,000 messages a day or more to their users. The requirements are SPF and DKIM on all mail, a DMARC record at minimum p=none, alignment between the From domain and one of the passing checks, a spam complaint rate kept below 0.3%, and one-click unsubscribe in the RFC 8058 sense on marketing mail.",
          },
          {
            kind: "p",
            text: "The complaint-rate threshold deserves attention because it is the one that is not a configuration task. 0.3% is three complaints in a thousand delivered messages, which a poorly targeted send to a stale list can exceed easily. Authentication gets you admitted; complaint rate is what keeps you there.",
          },
        ],
      },
      {
        heading: "How day3 handles it",
        blocks: [
          {
            kind: "p",
            text: "Connect a domain hosted on Cloudflare and day3 publishes the DKIM, SPF and DMARC records for you, then rechecks until the domain verifies rather than asking you to confirm you did it. On any other DNS host you get the exact records to paste. Either way the DKIM key signs with `d=` set to your domain, so alignment works rather than merely appearing to.",
          },
          {
            kind: "p",
            text: "The DMARC record day3 publishes starts at p=none deliberately, for the reason above. Tightening it is your call and your timing, because we cannot see what else sends as your domain and you can. [How day3 approaches deliverability](/deliverability) covers the rest of what sits alongside authentication: suppression, unsubscribe handling and reputation.",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "Do I need all three of SPF, DKIM and DMARC?",
        a: "Yes, if you want reliable delivery to Gmail and Yahoo. Since February 2024 both require SPF, DKIM and a DMARC record from bulk senders, and DMARC only means anything if one of the other two aligns with your visible From domain.",
      },
      {
        q: "What is DMARC alignment?",
        a: "It means the domain that passed SPF or DKIM has to match the domain in the From header your reader sees. Both checks can pass against your email provider's domain and still fail alignment with yours, which is the most common reason a setup that looks correct is not actually authenticating anything.",
      },
      {
        q: "Should I set DMARC to p=reject straight away?",
        a: "No. Start at p=none with a reporting address, read the aggregate reports for a few weeks to find every system that sends as your domain, fix what fails, then move through quarantine to reject. Starting at reject is how legitimate mail from your invoicing or helpdesk systems gets blocked without warning.",
      },
      {
        q: "Why does SPF fail when my email is forwarded?",
        a: "Because SPF checks the connecting server against your record, and after a forward the connecting server belongs to whoever forwarded it. Nothing is wrong with your setup. This is why DKIM, whose signature travels with the message, is the more dependable of the two.",
      },
      {
        q: "What is a DKIM selector?",
        a: "A label in the DNS name where your public key is published, such as selector1._domainkey.example.com. Selectors let one domain authorise several sending services independently, each with its own key, and let you rotate a key without downtime.",
      },
    ],
    related: [
      "page:/deliverability",
      "blog:one-click-unsubscribe-rfc-8058",
      "blog:transactional-and-marketing-one-domain",
      "for:saas",
      "feature:metrics",
      "page:/security",
    ],
  },

  // -------------------------------------------------------- 2. unsubscribe
  {
    slug: "one-click-unsubscribe-rfc-8058",
    title: "One-click unsubscribe: what RFC 8058 actually requires",
    published: "2026-08-12",
    updated: "2026-08-12",
    readMinutes: 6,
    topic: "Compliance",
    metaTitle: "One-click unsubscribe: what RFC 8058 requires",
    metaDescription:
      "The two headers one-click unsubscribe needs, why a confirmation page breaks it, and what Gmail and Yahoo expect from bulk senders. With the exact header values.",
    keywords: [
      "rfc 8058",
      "one-click unsubscribe",
      "list-unsubscribe header",
      "list-unsubscribe-post",
      "gmail unsubscribe requirement",
      "bulk sender unsubscribe",
    ],
    summary:
      "Two headers, one POST, no confirmation page. One-click unsubscribe is a small standard that a surprising number of senders implement incorrectly, and since 2024 Gmail and Yahoo treat getting it wrong as a deliverability problem.",
    keyTakeaways: [
      "It takes two headers, not one: List-Unsubscribe carrying an HTTPS URL, and List-Unsubscribe-Post carrying the literal value List-Unsubscribe=One-Click.",
      "The mailbox provider sends a POST to your URL. It must unsubscribe the recipient on that POST alone. A confirmation page or a login makes the implementation non-compliant.",
      "You still need a visible unsubscribe link in the message body. One-click is in addition, not instead.",
      "Gmail expects the unsubscribe to take effect within two days.",
      "Sending it on transactional mail is a mistake. It belongs on marketing and bulk mail.",
    ],
    sections: [
      {
        heading: "Where this came from",
        blocks: [
          {
            kind: "p",
            text: "The `List-Unsubscribe` header has existed since RFC 2369 in 1998, and for most of that time it was a courtesy: a hint some mail clients would surface as an unsubscribe button, pointing at either a URL or a mailto address. It had a design flaw. Some clients would fetch the URL to check it, and a plain GET request to an unsubscribe link is indistinguishable from a person clicking it, which meant automated scanning could unsubscribe people who never asked.",
          },
          {
            kind: "p",
            text: "RFC 8058, published in 2018, fixed that by moving the action to POST and requiring the sender to opt in explicitly with a second header. In February 2024 Gmail and Yahoo made it a requirement for bulk senders rather than a nicety, with one-click support specifically expected on marketing mail from June 2024.",
          },
        ],
      },
      {
        heading: "The two headers",
        blocks: [
          {
            kind: "code",
            caption: "Both headers are required. One without the other does nothing.",
            code: "List-Unsubscribe: <https://example.com/u/9fb2c1a4e7>\nList-Unsubscribe-Post: List-Unsubscribe=One-Click",
          },
          {
            kind: "p",
            text: "`List-Unsubscribe` holds the URL, in angle brackets. It may hold a comma-separated list including a `mailto:` alternative, and if it does, the HTTPS URL should come first. `List-Unsubscribe-Post` holds exactly one value, `List-Unsubscribe=One-Click`, and its presence is what tells the mailbox provider that a POST to that URL is safe and will be honoured.",
          },
          {
            kind: "p",
            text: "When a recipient presses the unsubscribe button their mail client shows, the provider sends a POST to your URL with `List-Unsubscribe=One-Click` as the request body, content type `application/x-www-form-urlencoded`. Your endpoint must unsubscribe them and return a success status.",
          },
        ],
      },
      {
        heading: "The four ways people get it wrong",
        blocks: [
          {
            kind: "list",
            items: [
              "Sending List-Unsubscribe without List-Unsubscribe-Post. The header is then treated as the old 1998 courtesy version, and one-click does not apply. This is the most common mistake.",
              "Answering the POST with a confirmation page. The standard requires the POST itself to complete the unsubscribe. \"Are you sure?\" is exactly what one-click removes, and a provider that gets a page instead of a completed action may treat your implementation as broken.",
              "Requiring authentication on the URL. The recipient is not logged in and the POST comes from the mailbox provider, not from a browser session. The URL has to carry its own unguessable token and work unauthenticated.",
              "Putting it on transactional email. A password reset with an unsubscribe header invites someone to opt out of a message they need. One-click belongs on marketing and bulk mail.",
            ],
          },
          {
            kind: "note",
            title: "Keep the body link too",
            text: "One-click does not replace the visible unsubscribe link in your email. Not every client surfaces the header button, and CAN-SPAM and equivalent rules elsewhere expect a clear opt-out mechanism in the message itself. Ship both.",
          },
        ],
      },
      {
        heading: "The endpoint",
        blocks: [
          {
            kind: "p",
            text: "The URL should carry a token that identifies the subscription without being guessable and without encoding the email address in a readable form. Sequential ids or base64-encoded addresses both let anyone unsubscribe anyone by iterating.",
          },
          {
            kind: "code",
            caption: "The shape of the request your endpoint receives",
            code: "POST /u/9fb2c1a4e7 HTTP/1.1\nHost: example.com\nContent-Type: application/x-www-form-urlencoded\nContent-Length: 26\n\nList-Unsubscribe=One-Click",
          },
          {
            kind: "p",
            text: "Return 200 on success. Be idempotent: providers retry, and a second POST for an already-unsubscribed address should succeed rather than error. And process it promptly. Gmail's guidance is that the unsubscribe takes effect within two days, which in practice means writing the suppression synchronously rather than dropping the request onto a queue you drain nightly.",
          },
        ],
      },
      {
        heading: "Why the complaint rate is the real reason to care",
        blocks: [
          {
            kind: "p",
            text: "The compliance framing undersells this. The practical value of an easy unsubscribe is that it is the alternative to the spam button, and those two actions have wildly different costs to you. An unsubscribe removes one address from your list. A spam complaint tells the mailbox provider that your mail is unwanted, and it is counted against the 0.3% threshold Gmail publishes for bulk senders.",
          },
          {
            kind: "p",
            text: "Anything that adds friction to leaving pushes people toward the button that hurts you more. A confirmation page, a login wall, a preferences centre with fifteen checkboxes: each one converts some number of would-be unsubscribes into complaints. Making it trivially easy to leave is the cheapest deliverability work available.",
          },
          {
            kind: "p",
            text: "Subscription topics are the one refinement worth adding, because they give someone a way to reduce your email without leaving entirely. That is a different thing from a preferences page that exists to talk people out of unsubscribing.",
          },
        ],
      },
      {
        heading: "How day3 handles it",
        blocks: [
          {
            kind: "p",
            text: "Both headers go on every campaign automatically, with a per-subscription token, and the endpoint suppresses on the POST itself with no confirmation step. The visible footer link ships alongside it, together with the postal address bulk mail is expected to carry. Transactional mail sent through the API does not get the headers, because it should not.",
          },
          {
            kind: "p",
            text: "Unsubscribes write to a per-sender suppression list that survives re-import, so bringing the same CSV back next month cannot re-subscribe someone who left.",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "What is RFC 8058?",
        a: "The standard defining one-click unsubscribe. It requires two headers, List-Unsubscribe with an HTTPS URL and List-Unsubscribe-Post with the value List-Unsubscribe=One-Click, and specifies that a POST to that URL must complete the unsubscribe without any further interaction.",
      },
      {
        q: "Do I need both List-Unsubscribe and List-Unsubscribe-Post?",
        a: "Yes. List-Unsubscribe alone is the older RFC 2369 behaviour and does not give you one-click. The List-Unsubscribe-Post header is what signals that a POST is safe and will be honoured, and omitting it is the most common implementation mistake.",
      },
      {
        q: "Can my unsubscribe URL show a confirmation page?",
        a: "Not for the one-click flow. The POST itself has to complete the unsubscribe. You can show a confirmation page to someone who arrives by clicking the link in the email body, but the POST from the mailbox provider must not require a second step.",
      },
      {
        q: "Does one-click unsubscribe replace the link in the email?",
        a: "No. Keep the visible unsubscribe link in the body. Not every mail client surfaces the header button, and opt-out rules generally expect a clear mechanism in the message itself.",
      },
      {
        q: "Should transactional email have an unsubscribe header?",
        a: "No. Password resets, receipts and magic links are messages the recipient needs, and offering to opt them out of those is a mistake. One-click unsubscribe belongs on marketing and bulk mail.",
      },
      {
        q: "How fast do I have to process an unsubscribe?",
        a: "Gmail's guidance for bulk senders is within two days. In practice that means writing the suppression as part of handling the request rather than batching it into a job you run overnight.",
      },
    ],
    related: [
      "page:/deliverability",
      "blog:spf-dkim-dmarc-explained",
      "blog:gdpr-double-opt-in",
      "feature:audiences",
      "for:saas",
      "page:/legal/acceptable-use",
    ],
  },

  // ----------------------------------------------------------- 3. pricing
  {
    slug: "per-subscriber-vs-per-send-email-pricing",
    title: "Per-subscriber vs per-send email pricing: which is cheaper, worked out",
    published: "2026-08-12",
    updated: "2026-11-29",
    readMinutes: 8,
    topic: "Pricing",
    metaTitle: "Per-subscriber vs per-send email pricing: which is cheaper?",
    metaDescription:
      "Paying per email sent is cheaper unless you mail your list close to daily, and weekly senders save the most. The one division that decides it, worked out, with calculators.",
    keywords: [
      "per subscriber vs per send pricing",
      "is paying per email send better than paying per subscriber",
      "pay per email sent",
      "email marketing pricing comparison",
      "email pricing model",
      "cheapest email marketing pricing",
      "unlimited subscribers email tool",
    ],
    summary:
      "Paying per email sent is cheaper at every cadence short of close to daily, which covers weekly and monthly senders and nearly every product and SaaS list. Paying per subscriber wins when you mail a large list close to every day, or when your list is small enough for a free plan's limits. One division tells you which you are: monthly sends over subscribers.",
    keyTakeaways: [
      "Divide your monthly sends by your subscriber count. Call it send intensity: how many emails each subscriber gets a month.",
      `Anything short of close to daily, per-send pricing is cheaper, and the gap grows as your list does. ${weeklyExample}`,
      `Close to daily, a per-subscriber plan's flat fee can win. ${crossoverSentence}`,
      "A list small enough for a competitor's free plan is the other case where per subscriber wins, as long as the free plan's limits suit you.",
      "The two curves diverge over time for most software teams, because lists compound and release cadence does not.",
      "Per-subscriber pricing has a hidden cost: it makes an accurate list expensive, so it quietly encourages you to keep a worse one.",
    ],
    sections: [
      {
        heading: "The one number that decides it",
        blocks: [
          {
            kind: "p",
            text: "Take the number of emails you send in a typical month and divide it by the number of people on your list. If you have 20,000 subscribers and send two campaigns to all of them, that is 40,000 sends over 20,000 subscribers, an intensity of 2. If you have 20,000 subscribers and send one campaign every other month, it is 10,000 over 20,000, an intensity of 0.5.",
          },
          {
            kind: "p",
            text: "Low intensity favours a per-send meter, because you are paying for the small number rather than the large one. High intensity favours a per-subscriber meter, because the subscriber count is fixed no matter how often you hit send. Everything else in this comparison is detail.",
          },
          {
            kind: "p",
            text: `The crossover sits much higher than most people guess. It is not at one email per subscriber a month, or even four: a per-send meter stays cheaper until each subscriber is getting an email close to every day. ${crossoverSentence}`,
          },
          {
            kind: "table",
            caption: `The same list, five sending cadences. day3's bill is off its plan ladder; the cheaper meter is worked out against Kit Creator billed yearly, prices checked ${KIT_VERIFIED_ON}.`,
            head: ["Subscribers", "Cadence", "Sends / month", "Intensity", "day3 per send", "Cheaper meter"],
            rows: cadenceRows.map(cadenceRow),
          },
        ],
      },
      {
        heading: "Why software teams land far below the crossover",
        blocks: [
          {
            kind: "p",
            text: "A list compounds. Every launch, every mention, every month of organic signups adds people, and nothing removes them except unsubscribes and bounces. It is a stock that only grows.",
          },
          {
            kind: "p",
            text: "Sending does not work like that. For a product team, sending is gated by having something worth announcing, which is gated by engineering time. You do not ship twice as often because your list doubled. So the numerator stays roughly flat while the denominator climbs, and intensity falls month after month.",
          },
          {
            kind: "p",
            text: "That is the structural reason per-subscriber pricing feels increasingly unfair to a growing software company and feels fine to a daily newsletter. The newsletter's intensity is pinned high by its format. The software company's drifts downward by default.",
          },
        ],
      },
      {
        heading: "The quiet cost of a per-contact meter",
        blocks: [
          {
            kind: "p",
            text: "There is a second effect that does not show up in a spreadsheet. When contacts cost money, every decision about your list becomes partly a billing decision.",
          },
          {
            kind: "list",
            items: [
              "Do we put trial signups on the list, or only paying customers?",
              "Should we delete the contacts who have not opened anything in a year?",
              "Do we keep the churned accounts, in case they come back?",
              "Can we afford to keep the people who unsubscribed, as a record that they did?",
            ],
          },
          {
            kind: "p",
            text: "Every one of those has a correct answer from your business's point of view and a different answer from your invoice's. Pruning a list to reduce a bill is a strange thing to be doing, and keeping no record of who opted out is actively risky: if you cannot see that someone unsubscribed in 2024, nothing stops a fresh import mailing them in 2026.",
          },
          {
            kind: "p",
            text: "When subscribers are free, all four questions collapse into one answer: keep the accurate list. That is worth something, even though it does not appear on either side of the price comparison.",
          },
        ],
      },
      {
        heading: "What to check beyond the meter",
        blocks: [
          {
            kind: "p",
            text: "Price per email is the headline, but three mechanics change the real cost more than the rate does.",
          },
          {
            kind: "list",
            items: [
              "Overage behaviour. Does exceeding your allowance charge you automatically, throttle you, or stop sending? An automatic overage on a per-send plan can turn a mistake into an invoice, which is why a hard cap is worth having.",
              "Rollover. Most allowances reset monthly and do not carry forward, so an occasional sender should size the plan to the month they actually send rather than to their annual average.",
              "Whether transactional counts. If your app sends password resets and receipts, running them through the same allowance is usually cheaper than a second vendor, but only if the allowance is sized for both. Add them to the numerator before you pick a tier.",
            ],
          },
          {
            kind: "note",
            title: "Do the arithmetic on your own numbers",
            text: "We are obviously not a neutral party here, and there is a real range of list shapes where a per-subscriber tool is the cheaper choice. Work out your own intensity before taking anyone's word for it, including ours.",
          },
        ],
      },
      {
        heading: "Check it against the tool you use now",
        blocks: [
          {
            kind: "p",
            text: "Intensity tells you which model should win. To see the actual numbers, run your list size and cadence through a calculator that reads each tool's published prices next to day3's. [All the pricing calculators](/pricing-calculators) are in one place, or go straight to the one you are comparing:",
          },
          {
            kind: "list",
            items: [
              "[Mailchimp vs day3](/mailchimp-pricing-calculator): contact-priced plans with a monthly send cap.",
              "[Kit vs day3](/kit-pricing-calculator): priced by subscribers.",
              "[MailerLite vs day3](/mailerlite-pricing-calculator): priced by subscribers.",
              "[beehiiv vs day3](/beehiiv-pricing-calculator): priced by subscribers.",
              "[Resend vs day3](/resend-pricing-calculator): transactional priced by emails sent, marketing priced by contacts, so this one prices both of Resend's plans against one per-send bill.",
            ],
          },
          {
            kind: "p",
            text: "Each calculator shows where the other tool comes out cheaper, not only where day3 does. If you would rather start from a list size, [what a list costs on day3](/pricing/for) has pages for 1,000 to 250,000 subscribers at four sending cadences, for example [10,000 subscribers](/pricing/for/10000-subscribers).",
          },
        ],
      },
      {
        heading: "How day3 prices it",
        blocks: [
          {
            kind: "p",
            text: `day3 meters sends only. Subscribers are unlimited on every paid plan, transactional email through the API draws on the same monthly allowance as campaigns, and there is no overage: sending pauses at the cap rather than billing past it. [The full plan ladder](/pricing) runs from ${firstTier.price}/mo for ${firstTier.emails} emails up to ${lastTier.price}/mo for ${lastTier.emails}, and you can move between them as your sending changes.`,
          },
          {
            kind: "p",
            text: "Which means the honest summary of who should pick it: if you mail your list anything less than close to daily, and especially if it is growing, this model is built for you. If you send a daily letter to a large list, it is not, and a per-subscriber tool will serve you better. [The comparisons](/compare) run the same arithmetic against specific tools if you want to check it against the one you use.",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "Is paying per email send better than paying per subscriber?",
        a: `For most lists, yes. Paying per send is cheaper at every cadence short of close to daily, which covers weekly, monthly and occasional newsletters and most SaaS and product teams. ${weeklyExample} Paying per subscriber is better for a large list you mail close to every day, or a list small enough to fit a free plan whose limits suit you.`,
      },
      {
        q: "Is per-send or per-subscriber email pricing cheaper?",
        a: `It depends on your send intensity: monthly sends divided by subscriber count, which is how many emails each subscriber gets a month. Until that gets close to daily, per-send pricing is cheaper and the gap widens as the list grows. ${crossoverSentence}`,
      },
      {
        q: "Why does my email bill go up when I have not sent more email?",
        a: "Because your tool meters subscribers rather than sends, so the bill tracks list growth. Crossing a subscriber tier raises the price whether or not you send anything that month.",
      },
      {
        q: "Does transactional email count toward a send allowance?",
        a: "On day3, yes: password resets, receipts and magic links draw on the same monthly allowance as campaigns, which is usually cheaper than paying a second vendor. Add your transactional volume to your monthly sends before choosing a tier.",
      },
      {
        q: "What happens if I go over my monthly email limit?",
        a: "On day3 sending pauses at the cap with no overage charge. Not every tool works that way, so it is worth checking: an automatic overage on a per-send plan can turn one mistargeted campaign into a large invoice.",
      },
      {
        q: "Do unused emails roll over to next month?",
        a: "On day3, no, and on most tools, no. Allowances reset each billing period. If you send rarely but heavily, size the plan to the month you actually send rather than to your monthly average.",
      },
    ],
    related: [
      "page:/pricing",
      "page:/pricing/for",
      "page:/pricing-calculators",
      "page:/mailchimp-pricing-calculator",
      "page:/kit-pricing-calculator",
      "compare:mailchimp-alternative",
      "page:/how-it-works",
    ],
  },

  // -------------------------------------------------------------- 4. GDPR
  {
    slug: "gdpr-double-opt-in",
    title: "Is double opt-in required by GDPR? No, but here is why to use it",
    published: "2026-08-12",
    updated: "2026-11-29",
    readMinutes: 8,
    topic: "Compliance",
    metaTitle: "Is double opt-in required by GDPR? No, and why to use it",
    metaDescription:
      "No: the GDPR never mentions double opt-in. It requires consent you can prove, and double opt-in is the cheapest proof. What to record, Germany, and the SaaS case.",
    keywords: [
      "is double opt in required by gdpr",
      "gdpr double opt-in",
      "gdpr double opt in",
      "does gdpr require double opt in",
      "is double opt in gdpr compliant",
      "double opt-in gdpr requirement for saas",
      "double opt-in legal requirements",
      "demonstrable consent gdpr",
      "consent record email list",
    ],
    summary:
      "No, double opt-in is not required by the GDPR. What the GDPR requires is consent you can demonstrate (Article 7(1)), and double opt-in is the most practical way to produce that proof. The distinction matters, because it tells you what you actually have to store.",
    keyTakeaways: [
      "Short answer: no. Double opt-in is not a GDPR requirement, and single opt-in can be lawful. In Germany it is the practical standard because courts expect the sender to prove consent.",
      "The GDPR does not mention double opt-in anywhere. It requires that consent be freely given, specific, informed and unambiguous, and that you be able to demonstrate it (Articles 4(11) and 7(1)).",
      "Double opt-in is evidence, not compliance. It is the cheapest way to produce the evidence Article 7(1) asks for.",
      "What to record: what they agreed to, the exact wording shown, when, and from where.",
      "Pre-ticked boxes are not consent. The CJEU settled that in Planet49 (C-673/17).",
      "Withdrawing consent must be as easy as giving it (Article 7(3)), which is a direct argument for one-click unsubscribe.",
      "This is a description of the rules, not legal advice. Get advice for your own situation.",
    ],
    sections: [
      {
        heading: "What the regulation actually says",
        blocks: [
          {
            kind: "p",
            text: "Search the GDPR text for \"double opt-in\" and you will find nothing, because the phrase is an industry practice rather than a legal term. What the regulation gives you is a definition and an obligation.",
          },
          {
            kind: "p",
            text: "Article 4(11) defines consent as \"any freely given, specific, informed and unambiguous indication of the data subject's wishes by which he or she, by a statement or by a clear affirmative action, signifies agreement to the processing of personal data relating to him or her\". Article 7(1) then adds the part that shapes your database: \"the controller shall be able to demonstrate that the data subject has consented\".",
          },
          {
            kind: "p",
            text: "So the requirement is not a particular signup flow. It is that you can show, later, that a specific person agreed to a specific thing at a specific time. Everything about double opt-in follows from trying to satisfy that cheaply.",
          },
          {
            kind: "note",
            title: "Not legal advice",
            text: "This is a plain-language description of what the rules say and how it maps onto the fields you need in a database. Your obligations depend on where you and your subscribers are, what you send, and how you got the addresses. Ask a lawyer about your specific case.",
          },
        ],
      },
      {
        heading: "Why single opt-in usually fails the evidence test",
        blocks: [
          {
            kind: "p",
            text: "A single opt-in form adds whatever was typed into it. That means the record you hold is \"someone, using this browser, typed this address into our form\". Which is not quite the claim you need to make, because you cannot show that the person who typed it is the person who owns the address.",
          },
          {
            kind: "p",
            text: "In practice single opt-in lists accumulate four kinds of entry that undermine both your compliance position and your deliverability: typos, other people's addresses entered maliciously or carelessly, bot submissions, and spam-trap addresses seeded specifically to catch senders who do not verify.",
          },
          {
            kind: "p",
            text: "Double opt-in closes the gap with one step. The address receives a confirmation email and nothing is sent to it until someone clicks the link inside. Now your record says \"the person who controls this mailbox took an affirmative action\", which is much closer to what Article 4(11) describes.",
          },
          {
            kind: "p",
            text: "Worth separating two questions that get run together here: whether single opt-in is **lawful** and whether it is **provable**. This section is about the second. [Opt-in, opt-out and the GDPR](/blog/gdpr-opt-in-vs-opt-out) takes the first, along with where the rules change by country.",
          },
        ],
      },
      {
        heading: "The fields to store",
        blocks: [
          {
            kind: "p",
            text: "If Article 7(1) is the requirement, then your consent record is the deliverable. At minimum it should capture:",
          },
          {
            kind: "table",
            head: ["Field", "Why it matters"],
            rows: [
              [
                "Timestamp of consent",
                "Establishes when, which matters for withdrawal, retention and any dispute",
              ],
              [
                "Source",
                "Which form, page, or import. Ties the consent to a context you can describe",
              ],
              [
                "The exact wording shown",
                "\"Informed\" means informed about something specific. If your wording changed in 2025, you need to know which version this person saw",
              ],
              [
                "Confirmation timestamp",
                "For double opt-in, the moment the link was clicked. This is the affirmative action itself",
              ],
              [
                "IP address",
                "Corroborating detail. Not required by name, but it is what turns a claim into a record",
              ],
              [
                "Withdrawal timestamp",
                "When they unsubscribed. Keeping this is how you prove you honoured it, and how you avoid re-mailing them after a future import",
              ],
            ],
          },
          {
            kind: "p",
            text: "That last row is the one people delete, on the theory that removing someone means removing their data. It does not follow. Keeping a suppression record of an address that asked never to be contacted is generally the more defensible position than deleting it and mailing them again next year, and it is usually treated as compatible with the original purpose rather than a new one.",
          },
        ],
      },
      {
        heading: "Three things that are not consent",
        blocks: [
          {
            kind: "list",
            items: [
              "A pre-ticked box. The Court of Justice settled this in Planet49 (C-673/17, 2019): consent requires an active choice, and a box the user has to untick is not one.",
              "Consent bundled into terms acceptance. \"Specific\" means the marketing consent has to be separable from signing up for the service. If declining the newsletter means not being able to use the product, the consent was not freely given.",
              "A purchased or scraped list. Whoever sold it to you cannot transfer consent that was given to them, if it was given at all. There is no version of this that produces a record you could show anyone.",
            ],
          },
          {
            kind: "p",
            text: "Worth separating from all of this: consent is not the only lawful basis, and marketing to your own existing customers about similar products may be permissible on a different footing. That route comes from the ePrivacy Directive rather than the GDPR, it is implemented differently in each member state, and it is narrower than most people hope. Do not assume it covers you without checking. [The soft opt-in guide](/blog/soft-opt-in-gdpr-pecr) walks through its conditions.",
          },
        ],
      },
      {
        heading: "Double opt-in for a SaaS signup",
        blocks: [
          {
            kind: "p",
            text: "A SaaS product usually has two lists that look alike and are not: people who signed up for the product, and people who signed up for the newsletter. They need different handling.",
          },
          {
            kind: "list",
            items: [
              "**Product signups.** If your signup flow already verifies the email address, that verification can double as the confirmation step, as long as marketing consent was a separate, unticked box on the same form. Record the box, the wording and the verification time together.",
              "**Paying customers.** Marketing to them about your own similar products may rest on the soft opt-in rather than consent, which needs no confirmation at all, only a refusal offered at checkout and in every email.",
              "**Newsletter and waitlist forms on the website.** These are where double opt-in earns its keep. Nothing verifies the address otherwise, and these forms attract typos, bots and spam traps.",
            ],
          },
          {
            kind: "p",
            text: "Where double opt-in is used, a few rules keep it clean. The confirmation email should do one thing: confirm. Put promotions in it and it is itself a marketing email sent before consent exists. Send it straight away, while the person is still looking for it. Send nothing else to the address until the link is clicked, and let unconfirmed signups expire rather than mailing them later.",
          },
          {
            kind: "p",
            text: "If part of your list is in Germany, treat double opt-in as required in practice: German courts put the burden of proving consent on the sender and accept double opt-in as the way to carry it. [Opt-in and opt-out email laws by country](/blog/email-opt-in-laws-by-country) has the other countries.",
          },
        ],
      },
      {
        heading: "Withdrawal has to be as easy as consent",
        blocks: [
          {
            kind: "p",
            text: "Article 7(3): \"It shall be as easy to withdraw as to give consent.\" If signing up took one click on a form, then leaving should take one click too, and a preferences centre that requires a login and four screens does not meet that standard.",
          },
          {
            kind: "p",
            text: "This lines up neatly with the deliverability argument for one-click unsubscribe, which is the rare case where the compliance requirement and the self-interested move are the same thing. Friction on the way out converts unsubscribes into spam complaints, and spam complaints cost you far more.",
          },
        ],
      },
      {
        heading: "How day3 handles it",
        blocks: [
          {
            kind: "p",
            text: "Double opt-in is on by default on every [signup form](/features/signup-forms), and you can turn it off per form for the cases where it makes sense, such as a form behind a login where the address is already verified. A pending signup gets the confirmation email and nothing else, and the link expires after 30 days. Confirmed signups store the form they came from, the signup and confirmation times, and the originating IP address. Keep a dated copy of your form wording alongside it.",
          },
          {
            kind: "p",
            text: "Unsubscribes are honoured immediately, written to a per-sender suppression list that survives re-import, and one-click unsubscribe headers go on every campaign. day3 is a Danish company with EU-only hosting and sub-processors, offers a DPA, and lists every sub-processor publicly.",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "Does the GDPR require double opt-in?",
        a: "No. The GDPR never mentions double opt-in. It requires that consent be freely given, specific, informed and unambiguous, and that you be able to demonstrate it. Double opt-in is the most practical way to produce that evidence, which is why it is treated as the standard, but it is not itself a legal requirement.",
      },
      {
        q: "Is double opt-in GDPR compliant?",
        a: "Yes. Double opt-in produces exactly what the GDPR asks for: a clear affirmative action by the person who controls the mailbox, with a timestamp you can show later. Compliance still depends on the rest of the form: no pre-ticked box, marketing separate from the terms, and clear wording about what they will receive.",
      },
      {
        q: "Is single opt-in GDPR compliant?",
        a: "It can be. An unticked, unbundled form the person submits themselves is an affirmative action. The weakness is proof: a single opt-in record cannot show that the person who typed the address owns the mailbox, which matters when someone complains.",
      },
      {
        q: "Is double opt-in required for SaaS products?",
        a: "Not by the GDPR. For product signups, an email verification step plus a separate unticked marketing box gives similar evidence. For newsletter and waitlist forms on your website, double opt-in is the sensible default, and in Germany it is the practical standard.",
      },
      {
        q: "What are the legal requirements for a double opt-in confirmation email?",
        a: "No law sets them out, but the safe practice is clear: send it immediately, keep it to the confirmation with no promotional content, send nothing else until the link is clicked, and record when the link was clicked. A confirmation email that carries advertising can itself count as marketing sent without consent.",
      },
      {
        q: "What do I need to record to prove email consent?",
        a: "When they consented, what form or page it came from, the exact wording they were shown, the confirmation timestamp if you use double opt-in, and ideally the originating IP. Keep the withdrawal timestamp too, so you can show you honoured an unsubscribe.",
      },
      {
        q: "Are pre-ticked consent boxes allowed?",
        a: "No. The Court of Justice of the European Union settled this in Planet49 (C-673/17): consent requires a clear affirmative action, and a box the user must untick does not qualify.",
      },
      {
        q: "Can I email customers without consent under legitimate interest?",
        a: "Sometimes, for existing customers about similar products, but that route comes from the ePrivacy Directive rather than the GDPR, is implemented differently in each member state, and is narrower than most senders assume. Do not rely on it without advice specific to your situation.",
      },
      {
        q: "Should I delete contacts who unsubscribe?",
        a: "Usually not entirely. Keeping a suppression record of an address that asked not to be contacted is what stops a future import from mailing them again, and is generally more defensible than deleting the record and re-adding them by accident later.",
      },
      {
        q: "Is buying an email list ever GDPR compliant?",
        a: "In practice, no. Consent given to one company cannot be transferred to another, and you would have no record showing what any individual on the list agreed to. It is also the fastest way to collect spam-trap hits and destroy your sending reputation.",
      },
    ],
    related: [
      "blog:gdpr-opt-in-vs-opt-out",
      "blog:soft-opt-in-gdpr-pecr",
      "blog:email-opt-in-laws-by-country",
      "page:/gdpr",
      "feature:signup-forms",
      "for:eu-companies",
      "page:/legal/dpa",
    ],
  },

  // ------------------------------------------------------ 5. one domain
  {
    slug: "transactional-and-marketing-one-domain",
    title: "Sending transactional and marketing email from one domain",
    published: "2026-08-12",
    updated: "2026-08-12",
    readMinutes: 8,
    topic: "Deliverability",
    metaTitle: "Transactional and marketing email on one domain",
    metaDescription:
      "Whether to send both kinds of mail from one domain, when subdomain separation is worth it, and the behaviours that must differ between them whatever you decide.",
    keywords: [
      "transactional vs marketing email",
      "separate subdomain for marketing email",
      "email sending domain reputation",
      "transactional email deliverability",
      "one domain for all email",
    ],
    summary:
      "Most teams end up with two email vendors, two sending identities and two reputations to watch. Consolidating is usually right, splitting by subdomain is sometimes right, and a few behaviours must differ either way.",
    keyTakeaways: [
      "Reputation attaches largely to the domain in your DKIM d= value, so what shares a domain shares a fate.",
      "At low to moderate volume, one well-authenticated domain is simpler and performs fine.",
      "At higher volume, or if your marketing mail attracts complaints, move bulk to a subdomain and keep transactional on the cleaner one.",
      "Whatever you choose: unsubscribes must apply to marketing and must not block transactional.",
      "Never put marketing content in a transactional message. It reclassifies the message and takes its exemptions with it.",
    ],
    sections: [
      {
        heading: "How the split usually happens",
        blocks: [
          {
            kind: "p",
            text: "Nobody designs this. Engineering needs password resets to work, so they wire up an email API. Later someone wants to send a product update, and a marketing tool is the obvious thing for that, so it gets set up separately. Both work. Nothing looks wrong.",
          },
          {
            kind: "p",
            text: "What you have acquired is two sending identities on the same brand, two reputations that mailbox providers score independently, two dashboards to check when a customer says an email never arrived, and two invoices for what is arguably one job. The cost is not obvious until the day the two interact.",
          },
        ],
      },
      {
        heading: "What reputation actually attaches to",
        blocks: [
          {
            kind: "p",
            text: "Mailbox providers score several identities at once: the sending IP, the domain in your DKIM `d=` value, and increasingly the brand as a whole. For most senders on shared provider infrastructure, the domain is the identity that matters most, because the IP is shared with other customers and the provider manages it.",
          },
          {
            kind: "p",
            text: "That has a direct consequence. If your marketing campaigns and your password resets both sign as `d=example.com`, they share one reputation. A campaign that collects complaints degrades the deliverability of the mail your product depends on, and a password reset that lands in spam is a support ticket and possibly a lost customer.",
          },
          {
            kind: "p",
            text: "The conservative response is subdomain separation: bulk mail signs as `mail.example.com`, transactional as `notify.example.com` or the root. Reputation is then tracked mostly separately, and a bad campaign is contained.",
          },
          {
            kind: "note",
            title: "Subdomains are not a firewall",
            text: "Providers do consider the parent domain and the overall brand, so a subdomain does not fully isolate you. It reduces blast radius; it does not eliminate it. Treat it as containment rather than as permission to send worse mail.",
          },
        ],
      },
      {
        heading: "When to consolidate and when to split",
        blocks: [
          {
            kind: "table",
            caption: "Which shape fits which situation",
            head: ["Your situation", "What to do"],
            rows: [
              [
                "Under a few tens of thousands of emails a month, permission-based list, complaint rate well under 0.1%",
                "One domain. The operational simplicity is worth more than the marginal isolation",
              ],
              [
                "Growing volume, or campaigns to a list you did not build entirely yourself",
                "Split: bulk on a subdomain, transactional on the root or its own subdomain",
              ],
              [
                "Any history of deliverability trouble on the marketing side",
                "Split, and keep transactional as far from it as you can",
              ],
              [
                "Two vendors today, both working, low volume",
                "Consolidating is still usually worth it for the single reputation and single allowance, but this is the least urgent case",
              ],
            ],
          },
          {
            kind: "p",
            text: "The thing worth avoiding in all four rows is the accidental version: two vendors, two reputations, nobody watching either, discovered when something breaks. Choosing one shape deliberately beats drifting into the other.",
          },
        ],
      },
      {
        heading: "What must differ between the two kinds",
        blocks: [
          {
            kind: "p",
            text: "Whether or not they share a domain, transactional and marketing mail have to behave differently in three specific ways.",
          },
          {
            kind: "list",
            items: [
              "Unsubscribes apply to marketing and must not apply to transactional. Someone who left your newsletter still needs their password reset and their receipt. Suppressing those because of a marketing opt-out is a broken product, not compliance.",
              "Hard bounces and complaints apply to both. A dead address is dead whatever you send it, and continuing to mail it damages your reputation regardless of the message type.",
              "One-click unsubscribe headers go on marketing only. Putting RFC 8058 headers on a password reset invites someone to opt out of a message they need.",
            ],
          },
          {
            kind: "p",
            text: "There is a fourth rule that is less about mechanics and more about not undermining yourself: do not put marketing content into transactional messages. A receipt with a promotion attached is, in most regulators' view and certainly in most recipients' view, a marketing message. It then needs an unsubscribe mechanism, and worse, it teaches people that your transactional mail is worth ignoring. The value of a receipt is that it is always relevant. Spend that carefully.",
          },
        ],
      },
      {
        heading: "The operational argument for consolidating",
        blocks: [
          {
            kind: "p",
            text: "The reputation argument cuts both ways, which is why the deciding factor for most small teams is operational rather than technical.",
          },
          {
            kind: "p",
            text: "With one system, a customer saying \"I never got the reset\" is one search. Monthly volume is one number against one allowance rather than two subscriptions sized independently and both slightly wrong. Domain authentication is done once. Bounce and complaint rates are one pair of gauges rather than two you have to remember to check separately. There is one place suppressions live, so an address that hard-bounced on a campaign is also refused for transactional, which is what you want and is easy to get wrong across two vendors.",
          },
          {
            kind: "p",
            text: "That last point is the underrated one. Split across two systems, suppression lists diverge. The marketing tool knows an address bounced; the transactional service does not, and keeps trying. Every one of those attempts is a small deposit against your reputation.",
          },
        ],
      },
      {
        heading: "How day3 handles it",
        blocks: [
          {
            kind: "p",
            text: "Campaigns and transactional email both leave the same verified domain and draw on the same monthly allowance, so a month of 18,000 password resets and 2,000 launch notes is a 20,000-email month on one bill. `POST /v1/emails` takes an Idempotency-Key so a network retry can never double-send a reset, even when the retry races the original request.",
          },
          {
            kind: "p",
            text: "The behavioural differences above are built in rather than left to you: unsubscribes are ignored for transactional and enforced for campaigns, hard bounces and complaints are refused for both from one shared suppression list, and one-click unsubscribe headers are added to campaigns only. If you would rather split by subdomain, verify the subdomain as its own sending domain and use it for campaigns.",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "Should I use a separate subdomain for marketing email?",
        a: "At higher volume or if your campaigns attract complaints, yes: put bulk mail on a subdomain and keep transactional on a cleaner one, so a bad campaign does not degrade your password resets. Under a few tens of thousands of emails a month with a permission-based list, one well-authenticated domain is simpler and performs fine.",
      },
      {
        q: "Can transactional and marketing email share a sending domain?",
        a: "Yes, and for small teams it is usually the better trade: one reputation to keep clean, one suppression list, one allowance, one place to look when an email does not arrive. The risk is that complaints on campaigns affect transactional deliverability, which is what subdomain separation mitigates.",
      },
      {
        q: "Do unsubscribes apply to transactional email?",
        a: "They should not. Someone who unsubscribed from your newsletter still needs their password reset and receipts, so a marketing opt-out must not suppress transactional mail. Hard bounces and spam complaints do apply to both, because those addresses damage your reputation whatever you send.",
      },
      {
        q: "Can I put a promotion in a receipt?",
        a: "Better not to. Adding marketing content to a transactional message tends to reclassify it as marketing, which brings unsubscribe obligations with it, and it trains recipients to treat your transactional mail as ignorable. The value of a receipt is that it is always relevant.",
      },
      {
        q: "What is the risk of using two separate email vendors?",
        a: "Two reputations scored independently, two dashboards, two allowances, and most importantly two suppression lists that drift apart. When the transactional service does not know an address hard-bounced on a campaign, it keeps mailing it, and every attempt costs you reputation.",
      },
    ],
    related: [
      "feature:api",
      "blog:spf-dkim-dmarc-explained",
      "compare:resend-alternative",
      "for:saas",
      "page:/deliverability",
      "feature:metrics",
    ],
  },

  // ------------------------------------------------------- 6. migration
  {
    slug: "migrate-email-list-without-losing-deliverability",
    title: "How to migrate an email list without wrecking your deliverability",
    published: "2026-08-12",
    updated: "2026-08-12",
    readMinutes: 8,
    topic: "Deliverability",
    metaTitle: "Migrate an email list without hurting deliverability",
    metaDescription:
      "The order matters: suppressions before contacts, same domain if you can, first send to your most engaged segment. A checklist for moving providers safely.",
    keywords: [
      "migrate email list",
      "change email marketing provider",
      "email list migration deliverability",
      "import suppression list",
      "domain warm up email",
      "switch email provider safely",
    ],
    summary:
      "Moving providers is mostly a data-import problem with one deliverability trap in it. Get the order right and mailbox providers barely notice. Get it wrong and you can undo years of reputation in one send.",
    keyTakeaways: [
      "Import your suppression list before your contacts, not after. This is the step people skip and the only one that is genuinely hard to undo.",
      "Keep the same sending domain if you can. Reputation follows the domain, so keeping it means keeping most of what you built.",
      "Import unsubscribed contacts as unsubscribed. A migration must never re-subscribe someone.",
      "Send your first campaign to your most engaged segment, not the whole list.",
      "If the list has been dormant for a year or more, treat it as needing re-permission rather than a warm-up.",
    ],
    sections: [
      {
        heading: "What you are actually protecting",
        blocks: [
          {
            kind: "p",
            text: "Two things carry your sending reputation: the domain you send from and, to a lesser degree for most senders, the IP address. On shared provider infrastructure the IP belongs to the provider and is their problem. The domain is yours, and it is where the value you have accumulated lives.",
          },
          {
            kind: "p",
            text: "That is the single most useful fact about migrations. If you keep the same sending domain, you keep most of your reputation, and the move is closer to invisible than people expect. If you change domain at the same time as changing provider, you are starting from zero on the identity that matters and doing it while also changing everything else.",
          },
          {
            kind: "p",
            text: "So: change one thing at a time. Move providers on your existing domain. If you also want to move to a subdomain for bulk mail, do that as a separate, later step with its own warm-up.",
          },
        ],
      },
      {
        heading: "Suppressions first. Always.",
        blocks: [
          {
            kind: "p",
            text: "Your suppression list is every address that hard-bounced, complained, or explicitly asked never to hear from you again. It is the most valuable file in your old account and the one nobody thinks to export.",
          },
          {
            kind: "p",
            text: "If you import contacts before suppressions, there is a window in which your new tool believes those addresses are mailable. If a campaign goes out in that window, you have mailed people who complained about you and addresses that are known dead, both of which are exactly what mailbox providers watch for. Some of those dead addresses will be spam traps, and a trap hit is worth considerably more damage than an ordinary bounce.",
          },
          {
            kind: "p",
            text: "Import them in the right order and something reassuring happens: the contact rows matching your suppression list get refused on the way in. That looks like an import error and is actually the guard working. Expect it, rather than debugging it.",
          },
          {
            kind: "note",
            title: "This is the irreversible one",
            text: "Almost every other mistake in a migration is fixable afterwards. Mailing your suppression list is not: the complaints are recorded, the trap hits are recorded, and you cannot take them back. If you do one thing from this article, do this one.",
          },
        ],
      },
      {
        heading: "The order of operations",
        blocks: [
          {
            kind: "steps",
            items: [
              "Export everything from the old provider while you still have access: contacts, custom fields, unsubscribes, and the suppression or blocklist. Do this before you cancel anything.",
              "Import the suppression list into the new tool.",
              "Import contacts, preserving status. Unsubscribed stays unsubscribed, with the original date if the format allows it.",
              "Map custom fields and rebuild segments. Check that merge tags resolve before you rely on them in a subject line.",
              "Authenticate the sending domain: DKIM signing as your domain, SPF including the new provider, DMARC left as it is if you already have one.",
              "Send a test to yourself and to a couple of colleagues on different mail providers. Check it renders, check the unsubscribe link works, check the From address is what you expect.",
              "Send the first real campaign to your most engaged segment only.",
              "Watch bounce and complaint rates on that send before widening.",
            ],
          },
          {
            kind: "p",
            text: "Step 5 is worth a note if you are keeping your old provider running in parallel: leave their DKIM selector and their SPF include in place until you have fully cut over. Both providers can authenticate the same domain simultaneously, because DKIM selectors are independent. Removing the old records early is a common way to break mail that is still in flight.",
          },
        ],
      },
      {
        heading: "The first send",
        blocks: [
          {
            kind: "p",
            text: "Resist the urge to make your first campaign on the new tool a big one. Not because the tool might fail, but because the first send is your only cheap chance to see whether anything is subtly wrong before it is wrong at scale.",
          },
          {
            kind: "p",
            text: "Send to your most engaged segment: the people who opened something recently. Their engagement is a positive signal, their bounce rate will be near zero because the addresses are demonstrably live, and their complaint rate will be low because they remember signing up. That is the best possible first impression to give a mailbox provider that is seeing a new sending path for your domain.",
          },
          {
            kind: "p",
            text: "Then read the numbers before widening. Bounce rate should be a fraction of a percent on an engaged segment; if it is higher, your import brought in rows it should not have. Complaint rate should be near zero; if it is not, you may have contacts on the list who do not remember you, which is a list problem rather than a migration problem.",
          },
        ],
      },
      {
        heading: "The dormant list problem",
        blocks: [
          {
            kind: "p",
            text: "There is one case where none of the above is enough, and it is common: the list you are migrating has not been emailed in a year or more.",
          },
          {
            kind: "p",
            text: "Those addresses have decayed. People changed jobs, providers recycled abandoned mailboxes into spam traps, and the ones that still work belong to people who have forgotten you exist. Mailing that list is a bad idea on any provider and a worse idea as your first send on a new one.",
          },
          {
            kind: "p",
            text: "Treat it as a re-permission exercise rather than a warm-up. Send to the most recently active slice, in small batches, and watch the numbers. Do not send to anyone who has not engaged in two years without accepting that you are gambling reputation on them. Under the GDPR there is a further question about whether consent that old is still a live basis for contacting someone, which is worth asking before the deliverability question.",
          },
        ],
      },
      {
        heading: "How day3 handles it",
        blocks: [
          {
            kind: "p",
            text: "Suppressions can be pushed straight in through the API before any contacts, and doing so makes day3 refuse the matching contact rows on import. CSV import takes email, first_name and last_name, dedupes, reports per-row results, and lets you retry only the rows that failed rather than restarting the batch. The API takes up to 1,000 contacts per call and upserts by plain email address, so a re-run is safe.",
          },
          {
            kind: "p",
            text: "Contacts already marked unsubscribed import with that status and the date they left. Domain verification publishes DKIM, SPF and DMARC through Cloudflare automatically, or hands you the records for any other DNS host, and rechecks until it verifies. Bounce and complaint gauges are scaled to the provider's own thresholds, so the first send tells you whether the import was clean.",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "How do I move an email list to a new provider without hurting deliverability?",
        a: "Import your suppression list first, then contacts with their statuses preserved, keep the same sending domain, authenticate it properly, and send your first campaign to your most engaged segment rather than the whole list. Changing provider and domain at the same time is the main thing to avoid.",
      },
      {
        q: "Why should I import suppressions before contacts?",
        a: "Because until the suppression list is in place, your new tool believes those addresses are mailable. A campaign in that window mails people who complained about you and addresses that are known dead, some of which are spam traps. It is the one migration mistake you cannot undo.",
      },
      {
        q: "Do I need to warm up a new email provider?",
        a: "If you keep the same sending domain, far less than people assume, because reputation follows the domain rather than the tool. Ramping your first few sends and starting with engaged recipients is still sensible. A genuine warm-up matters when you change domain or subdomain.",
      },
      {
        q: "Can two email providers authenticate the same domain at once?",
        a: "Yes. DKIM selectors are independent, so each provider publishes its own key under its own selector, and SPF can include both. Keep the old records in place until you have fully cut over: removing them early breaks mail that is still in flight.",
      },
      {
        q: "What should I do with a list I have not emailed in over a year?",
        a: "Treat it as needing re-permission rather than a warm-up. Send to the most recently engaged slice in small batches and watch bounce and complaint rates. Old addresses decay into spam traps, and there is a separate GDPR question about whether consent that old still supports contacting someone.",
      },
    ],
    related: [
      "compare:mailchimp-alternative",
      "feature:api",
      "blog:spf-dkim-dmarc-explained",
      "feature:audiences",
      "page:/deliverability",
      "compare:resend-alternative",
    ],
  },

  // ------------------------------------------- 7. opt-in vs opt-out (consent)
  /*
    Written against measured demand rather than a guess. Search Console shows the
    double opt-in guide picking up impressions for sixteen distinct queries, and
    roughly a third of them are a different question than the one that post
    answers: whether opt-out is ever allowed, whether single opt-in is legal, and
    what changes in Germany. Those were landing on a page about evidence and
    ranking in the 20s to 90s. This one takes that half of the cluster so each
    page has a single job.
  */
  {
    slug: "gdpr-opt-in-vs-opt-out",
    title: "GDPR opt-in vs opt-out for email: the rules, with examples",
    published: "2026-09-09",
    updated: "2026-11-29",
    readMinutes: 11,
    topic: "Compliance",
    metaTitle: "GDPR opt-in vs opt-out for email: the rules, with examples",
    metaDescription:
      "Under the GDPR, marketing email is opt-in: the person ticks an unticked box or submits a signup form. Opt-out only works for the soft opt-in to existing customers. Examples, a table and FAQ.",
    keywords: [
      "gdpr opt in or opt out",
      "gdpr opt in vs opt out",
      "gdpr opt in email",
      "gdpr opt out examples",
      "gdpr opt in examples",
      "gdpr unsubscribe rules",
      "single opt in gdpr",
      "gdpr newsletter opt in",
      "eprivacy article 13 consent",
    ],
    summary:
      "Marketing email to people in the EU is opt-in: before you send, the person has to do something that says yes, like ticking an unticked box or submitting a newsletter form. Opt-out, meaning pre-ticked boxes, small print or silence, is not consent under the GDPR. The one place opt-out works is the soft opt-in for your own existing customers.",
    keyTakeaways: [
      "The answer: opt-in. Marketing email in the EU needs prior consent (ePrivacy Directive Article 13(1)), and consent needs a clear affirmative action (GDPR Article 4(11)).",
      "Opt-out is not consent. Recital 32 of the GDPR names silence, pre-ticked boxes and inactivity as things that do not count.",
      "The one exception is the soft opt-in (ePrivacy Article 13(2)): your own customers, your own similar products, a way to object at signup and in every email.",
      "Every marketing email still needs a working opt-out. Withdrawing consent has to be as easy as giving it (Article 7(3)), and the right to object to direct marketing is absolute (Article 21(3)).",
      "Single opt-in can be lawful consent. It is weak evidence of it, which is a separate problem. Double opt-in is not required by the GDPR.",
      "Germany is the strictest common case. Courts there put the burden of proof on the sender, and double opt-in is the accepted way to carry it.",
      "This is a description of the rules, not legal advice. Get advice for your own situation.",
    ],
    sections: [
      {
        heading: "The short answer: opt-in, with one exception",
        blocks: [
          {
            kind: "p",
            text: "If you send marketing email to people in the EU, the default is opt-in. The person has to take an action that means yes before the first marketing email goes out, and you have to be able to show later that they did. An opt-out model, where you add people and let them leave, does not meet that bar.",
          },
          {
            kind: "p",
            text: "The exception is narrow. Where someone bought from you, you can email them about your own similar products without asking first, as long as you offered a way to say no when you took their address and in every email since. That is the soft opt-in, and [it has its own guide](/blog/soft-opt-in-gdpr-pecr).",
          },
          {
            kind: "table",
            caption: "The four models side by side",
            head: ["Model", "What it means", "OK for EU marketing email?"],
            rows: [
              [
                "Opt-in (hard opt-in)",
                "The person actively says yes first: ticks an unticked box, or submits a form that is clearly a newsletter signup",
                "Yes. This is the default the law expects",
              ],
              [
                "Double opt-in",
                "Opt-in, then a confirmation email with a link they click before anything else is sent",
                "Yes. Not required by the GDPR, but the strongest evidence of consent",
              ],
              [
                "Soft opt-in",
                "Existing customer, your own similar products, a chance to refuse at signup and in every email",
                "Yes, within those limits. An ePrivacy exception, not a GDPR one",
              ],
              [
                "Opt-out",
                "You add people unless they object: pre-ticked boxes, small print, silence",
                "No. Recital 32 rules it out as consent",
              ],
            ],
          },
          {
            kind: "note",
            title: "Not legal advice",
            text: "This is a plain-language description of what the rules say and how it maps onto a signup form. Your obligations depend on where you and your subscribers are, what you send, and how you got the addresses. Ask a lawyer about your specific case.",
          },
        ],
      },
      {
        heading: "Why two laws govern one email",
        blocks: [
          {
            kind: "p",
            text: "Most confusion about email consent comes from treating the GDPR as the only rule in play. It is not, and the two laws that apply answer different questions.",
          },
          {
            kind: "p",
            text: "The GDPR tells you what consent has to look like when you rely on it. The ePrivacy Directive (2002/58/EC), as amended, tells you when unsolicited marketing by electronic mail needs consent at all. Article 13(1) sets the default: prior consent. So the GDPR supplies the definition and ePrivacy supplies the trigger.",
          },
          {
            kind: "p",
            text: "The practical consequence is that a lawful basis you might reach for elsewhere in the GDPR does not automatically release you from Article 13. Legitimate interest under Article 6(1)(f) is a real basis for plenty of processing, but it does not substitute for the consent Article 13 asks for before you send marketing email to someone who never asked for it. How much room this leaves, particularly for business addresses, varies by member state; treat anyone who states it flatly either way with suspicion.",
          },
          {
            kind: "p",
            text: "Because ePrivacy is a directive, each country wrote its own version of it. That is why the same email can be fine in one member state and actionable in another. [Opt-in and opt-out email laws by country](/blog/email-opt-in-laws-by-country) puts the EU, UK, US, Canada and Australia in one table.",
          },
        ],
      },
      {
        heading: "Opt-out is not consent, and the text says so",
        blocks: [
          {
            kind: "p",
            text: "Article 4(11) requires a \"clear affirmative action\". Recital 32 then removes any remaining ambiguity by naming what does not count: \"Silence, pre-ticked boxes or inactivity should not therefore constitute consent.\"",
          },
          {
            kind: "p",
            text: "This is why an opt-out model fails. A checkbox already ticked when the page loads, a line of small print saying you will be added unless you object, an unticked box that adds you anyway: none of these produce an affirmative action, so none of them produce consent. The Court of Justice settled the pre-ticked case directly in Planet49 (C-673/17, 2019).",
          },
          {
            kind: "p",
            text: "The same logic rules out bundling. Consent has to be specific, and Article 7(4) asks whether a service was made conditional on consent it does not need. A single box covering account terms and marketing at once does not give you consent to market. Separate the two and you have a defensible record; combine them and you have neither.",
          },
        ],
      },
      {
        heading: "Signup form examples: compliant and not",
        blocks: [
          {
            kind: "p",
            text: "Here are seven forms you will recognise, with the verdict for marketing email to people in the EU. The wording is illustrative; what matters is the mechanism.",
          },
          {
            kind: "code",
            caption: "1. Compliant: a dedicated newsletter form",
            code: "Get the monthly changelog\nOne email a month about what we shipped. Unsubscribe any time.\n\n[ you@company.com        ]  [ Subscribe ]",
          },
          {
            kind: "p",
            text: "No checkbox needed. The form does one thing, says what it is next to the button, and the person submits it. Submitting is the affirmative action.",
          },
          {
            kind: "code",
            caption: "2. Compliant: an unticked box at signup or checkout",
            code: "[ ] Email me product news and offers. You can unsubscribe in any email.\n\n[ Create account ]",
          },
          {
            kind: "p",
            text: "The box loads empty and is separate from the terms. The account works whether or not they tick it.",
          },
          {
            kind: "code",
            caption: "3. Compliant soft opt-in: an existing customer offered a way to refuse",
            code: "We'll email you about features and plans related to your subscription.\n[ ] No thanks, don't send me these\n\n[ Pay and continue ]",
          },
          {
            kind: "p",
            text: "This works only because it is a purchase, the emails are about your own similar products, and the refusal is offered right there. Use the same form for a newsletter signup and it fails, because there was no sale.",
          },
          {
            kind: "code",
            caption: "4. Not compliant: a pre-ticked box",
            code: "[x] Yes, send me offers and news\n\n[ Create account ]",
          },
          {
            kind: "p",
            text: "Ruled out by Recital 32 and by Planet49. Unticking a box is not the person saying yes.",
          },
          {
            kind: "code",
            caption: "5. Not compliant: marketing bundled into the terms",
            code: "By creating an account you agree to our Terms of Service and\nto receive marketing emails from us.\n\n[ Create account ]",
          },
          {
            kind: "p",
            text: "Not specific, and not freely given, because the only way to use the product is to accept the marketing. The terms part is fine; the marketing clause gives you nothing.",
          },
          {
            kind: "code",
            caption: "6. Not compliant: consent by silence",
            code: "We may send you occasional updates. If you'd rather not hear\nfrom us, email privacy@company.com.",
          },
          {
            kind: "p",
            text: "Inactivity is named in Recital 32 as insufficient. This is opt-out in its purest form.",
          },
          {
            kind: "code",
            caption: "7. Risky: marketing as the price of a download",
            code: "Enter your email to download the 2026 benchmark report.\nYou'll also join our weekly newsletter.\n\n[ you@company.com        ]  [ Download ]",
          },
          {
            kind: "p",
            text: "Regulators read Article 7(4) as questioning consent that is the condition for something else. Some accept a fair exchange; many do not, and the EDPB's consent guidelines (05/2020) lean against it. The safe version adds an unticked box for the newsletter and sends the report either way.",
          },
          {
            kind: "table",
            caption: "The seven examples at a glance",
            head: ["Example", "Verdict", "Why"],
            rows: [
              ["Dedicated newsletter form", "Compliant", "Submitting is the affirmative action, and the purpose is stated"],
              ["Unticked box at signup", "Compliant", "Active choice, separate from the terms"],
              ["Customer with a refusal box", "Compliant soft opt-in", "Sale, similar products, refusal offered at collection"],
              ["Pre-ticked box", "Not compliant", "Recital 32 and Planet49 (C-673/17)"],
              ["Bundled into terms", "Not compliant", "Not specific, not freely given (Article 7(4))"],
              ["Consent by silence", "Not compliant", "Inactivity is not consent (Recital 32)"],
              ["Newsletter as the price of a download", "Risky", "Conditional consent, contested under Article 7(4)"],
            ],
          },
        ],
      },
      {
        heading: "Opt-out still matters: examples of doing it right",
        blocks: [
          {
            kind: "p",
            text: "Opt-out is not a way to get consent, but every marketing email needs one anyway. Article 7(3) says withdrawing consent must be as easy as giving it. Article 21(2) and (3) give people an absolute right to object to direct marketing, and once they do, the processing for marketing stops. The soft opt-in only survives if a refusal is offered in every message.",
          },
          {
            kind: "p",
            text: "The GDPR sets no fixed number of days to act on an unsubscribe; it expects you to stop without undue delay. In practice, Gmail and Yahoo require bulk senders to honour unsubscribes within two days, and US law sets a ten business day ceiling. Aim for immediately. These are good opt-out mechanisms:",
          },
          {
            kind: "list",
            items: [
              "An unsubscribe link in every footer that works in one click, with no login and no \"are you sure\" maze.",
              "A one-click `List-Unsubscribe` header (RFC 8058), so the mailbox's own unsubscribe button works. [How it works](/blog/one-click-unsubscribe-rfc-8058).",
              "A preference page that offers \"only stop product news\" next to \"stop everything\", without hiding the second option.",
              "A refusal box at checkout, for customers you will email under the soft opt-in.",
              "A reply of \"unsubscribe\" or \"stop\" honoured by a person, if your mail is sent from a monitored address.",
            ],
          },
          {
            kind: "p",
            text: "And the ones that fail: an unsubscribe link that requires a login, a form that asks for a reason before it will act, a page that only offers \"less email\", or an unsubscribe that takes effect \"within 30 days\".",
          },
        ],
      },
      {
        heading: "The soft opt-in, briefly",
        blocks: [
          {
            kind: "p",
            text: "Article 13(2) of the ePrivacy Directive lets you market your own similar products to a customer whose address you got in the context of a sale, without fresh consent, provided you gave them a clear and free way to object when you collected it and in every message since. In UK usage, this is the soft opt-in and the regular kind is the hard opt-in.",
          },
          {
            kind: "list",
            items: [
              "\"In the context of a sale\" means a customer. A newsletter signup is not a sale, and a free trial is a stretch in most readings.",
              "\"Similar products\" means adjacent to what they bought, not everything you sell.",
              "\"Own\" excludes marketing on behalf of anyone else. You cannot lend it to a partner.",
              "The refusal has to be offered at collection. If you did not offer it then, you cannot rely on the soft opt-in later.",
            ],
          },
          {
            kind: "p",
            text: "Every clause has a catch, and member states implemented it differently. [Soft opt-in under GDPR and PECR](/blog/soft-opt-in-gdpr-pecr) walks through each condition with examples, including the UK version, which is a little wider.",
          },
        ],
      },
      {
        heading: "Single opt-in vs double opt-in",
        blocks: [
          {
            kind: "p",
            text: "Nothing in either law names double opt-in, so single opt-in is not automatically unlawful. Someone typing their address into an unticked, unbundled form and submitting it has taken a clear affirmative action. On the face of it, that is consent.",
          },
          {
            kind: "p",
            text: "The problem arrives with Article 7(1), which requires that you be able to demonstrate consent. A single opt-in record shows that somebody using some browser submitted this address. It does not show that the person who submitted it controls the mailbox, and that gap is exactly what a complaint puts pressure on.",
          },
          {
            kind: "p",
            text: "So single opt-in is a legality question you probably pass and an evidence question you probably fail. Double opt-in is not a stricter reading of the law; it is the cheapest way to make the evidence question go away, and it removes the typos, malicious signups and spam traps that damage your sending reputation regardless of which law applies. [Is double opt-in required by GDPR?](/blog/gdpr-double-opt-in) covers what to record either way.",
          },
        ],
      },
      {
        heading: "Where Germany differs",
        blocks: [
          {
            kind: "p",
            text: "\"Double opt-in Germany\" is a common search for a reason. German law on unsolicited advertising sits in the Act Against Unfair Competition (UWG), where section 7 treats marketing email without express prior consent as an unreasonable nuisance, actionable by competitors and consumer associations rather than only by a regulator.",
          },
          {
            kind: "p",
            text: "That enforcement route is what changes the calculation. German courts have consistently placed the burden of proving consent on the sender, and double opt-in is the method they accept as discharging it. The Federal Court of Justice addressed the mechanism directly in a 2011 decision (I ZR 164/09). No statute writes the phrase \"double opt-in\" into German law; the case law simply makes it the practical standard for anyone who might have to prove consent in a German court.",
          },
          {
            kind: "p",
            text: "Austria takes a comparably strict line through its telecommunications law, and several other member states sit somewhere between the German position and the directive's baseline. If any meaningful share of your list is German, double opt-in is the sensible default, and it is why day3 does it by default everywhere rather than making it a per-country setting.",
          },
          {
            kind: "note",
            title: "\"RGPD\" is the same law",
            text: "RGPD is simply the GDPR's name in French, Spanish and Portuguese (Règlement général sur la protection des données, and so on). There is no separate French or Spanish consent regulation to comply with; the divergence between countries comes from their ePrivacy implementations, not from the GDPR itself.",
          },
        ],
      },
      {
        heading: "What this means for a signup form",
        blocks: [
          {
            kind: "p",
            text: "Translated into decisions you actually make when building the form:",
          },
          {
            kind: "steps",
            items: [
              "Never pre-tick. If there is a marketing checkbox, it loads empty.",
              "Keep marketing separate from terms. One box, one purpose.",
              "Say what they are subscribing to, in words next to the button, and keep a copy of that wording with the date it went live.",
              "If you also collect a phone number for texts, give SMS its own box. [Email and SMS consent](/blog/email-sms-consent-separate-checkboxes) explains why.",
              "Confirm the address before you send anything else to it, so your record covers the mailbox owner and not just the browser.",
              "Store the timestamp, the source, and the confirmation. These are what Article 7(1) turns into a question later.",
              "Put withdrawal in every message. Article 7(3) requires it to be as easy as giving consent, which is a direct argument for one-click unsubscribe.",
              "Keep the consent record after an unsubscribe. Deleting it destroys your evidence that the earlier sending was lawful.",
            ],
          },
          {
            kind: "p",
            text: "The last one catches people out, because it looks like the opposite of a deletion right. An unsubscribe withdraws consent to send; it is not automatically an erasure request, and honouring it by deleting the record leaves you unable to account for what you sent before. Suppression rather than deletion is the usual answer.",
          },
        ],
      },
      {
        heading: "How day3 handles it",
        blocks: [
          {
            kind: "p",
            text: "day3's [signup forms](/features/signup-forms) are double opt-in by default. A pending signup gets the confirmation email and nothing else until the link is clicked. The subscriber record keeps the form it came from, when they signed up, when they confirmed, and the IP address they signed up from. Keep a dated copy of your form wording alongside it; that part is yours.",
          },
          {
            kind: "p",
            text: "Unsubscribing is one click and honours RFC 8058, so the mailbox provider's own unsubscribe button works. Topics let people leave one kind of email, such as promotions, without leaving everything. Withdrawal lands in suppression, not deletion, so the address stops receiving mail and a later import cannot add it back. day3 is EU-hosted, and [the GDPR page](/gdpr) lists the sub-processors and the DPA.",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "Does the GDPR require opt-in or opt-out for email marketing?",
        a: "Opt-in. Article 13(1) of the ePrivacy Directive requires prior consent for marketing email, and GDPR Article 4(11) requires that consent to be a clear affirmative action. Opt-out models such as pre-ticked boxes or small print do not qualify. The one exception is the soft opt-in for your own existing customers.",
      },
      {
        q: "Is opt-out ever allowed under the GDPR?",
        a: "Not as a way to get consent: Recital 32 rules out silence, pre-ticked boxes and inactivity. Opt-out is allowed under the ePrivacy soft opt-in, where an existing customer is emailed about your own similar products and was offered a way to refuse at signup and in every message.",
      },
      {
        q: "What are examples of GDPR-compliant opt-in?",
        a: "A dedicated newsletter form that says what the person will get next to the button, or an unticked checkbox at signup or checkout that is separate from the terms. Double opt-in, where the person also clicks a link in a confirmation email, is the strongest version.",
      },
      {
        q: "What are examples of GDPR opt-out mechanisms?",
        a: "An unsubscribe link in every email that works in one click, a one-click List-Unsubscribe header so the mailbox's own button works, a preference page offering per-topic and full unsubscribe, and a refusal box at checkout for soft opt-in customers.",
      },
      {
        q: "Is single opt-in legal under the GDPR?",
        a: "It can be. An unticked, unbundled form that someone submits themselves is an affirmative action. The difficulty is Article 7(1), which requires you to be able to demonstrate consent, and a single opt-in record cannot show that the person who typed the address controls the mailbox.",
      },
      {
        q: "What are the GDPR rules for unsubscribing?",
        a: "Withdrawing consent must be as easy as giving it (Article 7(3)), and people have an absolute right to object to direct marketing (Article 21(2) and (3)). Every marketing email needs a working opt-out, and you must stop without undue delay. Gmail and Yahoo require bulk senders to honour unsubscribes within two days.",
      },
      {
        q: "Do I need separate opt-in checkboxes for email and SMS?",
        a: "The law does not say \"one box per channel\" in so many words, but consent must be specific and informed, and people must be able to withdraw it. A separate unticked box per channel is the clearest way to meet that and lets someone leave texts without leaving email.",
      },
      {
        q: "Is double opt-in legally required in Germany?",
        a: "No statute names it, but German courts place the burden of proving consent on the sender and accept double opt-in as the way to discharge it, with the Federal Court of Justice addressing the mechanism in I ZR 164/09 (2011). Because section 7 UWG lets competitors and consumer associations bring claims, the practical standard is stricter than the directive's baseline.",
      },
      {
        q: "Can legitimate interest replace consent for marketing email?",
        a: "Not straightforwardly. Legitimate interest under Article 6(1)(f) is a GDPR lawful basis, but the consent requirement for unsolicited marketing email comes from Article 13 of the ePrivacy Directive, which the GDPR does not displace. How much room this leaves, particularly for B2B, varies by member state.",
      },
      {
        q: "Should I delete the consent record when someone unsubscribes?",
        a: "Generally no. An unsubscribe withdraws consent to receive further email; it is not automatically an erasure request. Deleting the record removes your evidence that the earlier sending was lawful, so suppression rather than deletion is the usual approach.",
      },
    ],
    related: [
      "blog:soft-opt-in-gdpr-pecr",
      "blog:gdpr-double-opt-in",
      "blog:email-opt-in-laws-by-country",
      "blog:email-sms-consent-separate-checkboxes",
      "page:/gdpr",
      "feature:signup-forms",
      "for:eu-companies",
      "blog:one-click-unsubscribe-rfc-8058",
    ],
  },
  // ------------------------------------------------- 8. why mail lands in spam
  /*
    The highest-volume query in this whole cluster, and the one most likely to be
    answered badly elsewhere: the usual article lists twenty "spam trigger words"
    and never mentions DMARC alignment. So this one is ordered by what actually
    decides delivery, cheapest check first, and it says plainly where a fix is a
    judgement call rather than a rule.

    On the numbers: the complaint-rate thresholds are Google's own published
    sender guidelines, quoted as theirs rather than stated as universal law,
    because Microsoft and others do not publish an equivalent figure.
  */
  {
    slug: "why-email-goes-to-spam",
    title: "Why your newsletter goes to spam, and the eight things that fix it",
    published: "2026-09-18",
    updated: "2026-09-18",
    readMinutes: 11,
    topic: "Deliverability",
    metaTitle: "Why your email goes to spam (and how to fix it)",
    metaDescription:
      "Spam placement is almost never about the words in your subject line. It is authentication, complaints and engagement, in that order. The eight real causes, each with a fix.",
    keywords: [
      "why does my email go to spam",
      "newsletter going to spam",
      "email goes to spam gmail",
      "fix email deliverability",
      "emails landing in junk folder",
      "avoid spam folder newsletter",
    ],
    summary:
      "Nearly every guide on this blames your subject line. Mailbox providers care far more about whether your domain is authenticated, how many people mark you as spam, and whether anyone opens what you send.",
    keyTakeaways: [
      "Check authentication first. An unaligned DMARC result explains more spam placement than every other cause put together, and it is the cheapest thing to fix.",
      "Google asks bulk senders to keep spam complaints under 0.3% and says to aim below 0.1%. Above that line, nothing else you do matters much.",
      "Sending to people who never opted in, or who have not opened anything in a year, is what turns a healthy list into a filtered one.",
      "Spam-word lists are close to useless. Filters have been engagement-based for years.",
      "Fix in this order: authentication, complaints, list hygiene, volume ramp, then content.",
    ],
    sections: [
      {
        heading: "What the filter is actually deciding",
        blocks: [
          {
            kind: "p",
            text: "A mailbox provider is answering three questions when your email arrives. Can I prove who sent this? Do people who get mail from this sender want it? Is this sender behaving like the senders I already trust? Content is a tiebreaker, a long way down the list, which is why rewriting your subject line rarely moves anything.",
          },
          {
            kind: "p",
            text: "Those three questions map to authentication, engagement and reputation. Reputation attaches to your sending domain, not to the tool you send with, which cuts both ways: switching providers does not reset a bad reputation, and it does not cost you a good one either.",
          },
          {
            kind: "note",
            title: "Work in this order",
            text: "The eight causes below are ordered by how often they are the real problem and how cheap they are to rule out. Do not skip to the content section. Roughly nine times in ten the answer is in the first three.",
          },
        ],
      },
      {
        heading: "1. Your domain is not authenticated, or not aligned",
        blocks: [
          {
            kind: "p",
            text: "SPF, DKIM and DMARC are the proof-of-identity layer. Most people who think they have set these up have set up two of the three, or have DMARC published but failing alignment, which is worse than not having it because you are now advertising a policy you do not pass.",
          },
          {
            kind: "p",
            text: "Alignment is the part that catches everyone. It is not enough for SPF and DKIM to pass. The domain they pass for has to match the domain in your visible From address. A message can pass SPF for your provider's domain and still fail DMARC, because the two domains do not line up.",
          },
          {
            kind: "steps",
            items: [
              "Send yourself a message and view the original. Look for the authentication results header.",
              "Check that SPF, DKIM and DMARC all say pass. Two out of three is a fail.",
              "Check the domain beside the DKIM pass matches the domain in your From address.",
              "If DMARC is missing, publish it at p=none first and read the reports before tightening it.",
            ],
          },
          {
            kind: "p",
            text: "The full walkthrough, including the records themselves and the order to roll them out without blocking your own mail, is in the authentication guide.",
          },
        ],
      },
      {
        heading: "2. You are sending from a free or unrelated domain",
        blocks: [
          {
            kind: "p",
            text: "A From address at gmail.com, outlook.com or yahoo.com sent through a bulk provider will fail DMARC, because those domains publish policies that say only their own servers may send as them. This is not a configuration you can fix from your side. It is the policy working as designed.",
          },
          {
            kind: "p",
            text: "Send from a domain you control and can add DNS records to. If you want replies to reach your Gmail, set the reply-to address rather than the from address.",
          },
        ],
      },
      {
        heading: "3. Your complaint rate is over the line",
        blocks: [
          {
            kind: "p",
            text: "When someone presses the spam button, that is a direct signal that outweighs almost everything else. Google's sender guidelines ask bulk senders to keep the reported spam rate below 0.3% and recommend staying under 0.1%. Those are Google's published numbers; other providers do not publish an equivalent, but they measure the same thing.",
          },
          {
            kind: "table",
            caption: "Complaint rate, roughly what it means",
            head: ["Rate", "Reading", "What to do"],
            rows: [
              ["Under 0.1%", "Healthy", "Nothing. Keep an eye on it after each send."],
              ["0.1% to 0.3%", "Warning", "Tighten who you mail. Stop sending to the unengaged."],
              ["Over 0.3%", "Failing", "Stop broad sends. Mail only recent, engaged contacts until it recovers."],
            ],
          },
          {
            kind: "p",
            text: "The usual cause of a high complaint rate is not bad content. It is that people do not remember signing up, or cannot find the unsubscribe link and use the spam button as one instead. Which leads directly to the next two.",
          },
        ],
      },
      {
        heading: "4. There is no one-click unsubscribe",
        blocks: [
          {
            kind: "p",
            text: "Bulk senders are expected to support one-click unsubscribe, the list header defined in RFC 8058, and to process those requests within a couple of days. Without it, the only exit a reader can find quickly is the spam button, and every one of those costs you far more than an unsubscribe would have.",
          },
          {
            kind: "p",
            text: "Make the visible unsubscribe link obvious too. Hiding it in small grey text is a false economy that converts unsubscribes into complaints.",
          },
        ],
      },
      {
        heading: "5. You are mailing people who never really opted in",
        blocks: [
          {
            kind: "p",
            text: "Purchased lists, scraped addresses, conference badge dumps and contacts imported from a CRM that collected them for something else are the fastest way to a filtered domain. Some of those addresses are spam traps: recycled or purpose-made addresses that exist only to catch senders who did not get permission.",
          },
          {
            kind: "list",
            items: [
              "Only mail addresses that asked for this specific kind of email.",
              "Keep the opt-in record: source and timestamp, per contact.",
              "If a list has been sitting unused for a year, treat it as cold rather than mailing it in one go.",
              "Never import a list you did not collect yourself.",
            ],
          },
        ],
      },
      {
        heading: "6. Your list has gone stale",
        blocks: [
          {
            kind: "p",
            text: "Engagement is a ranking signal. A list where most people never open anything tells the filter that your mail is unwanted, and that judgement then applies to the people who do want it. The fix is unglamorous: stop mailing the people who stopped reading.",
          },
          {
            kind: "steps",
            items: [
              "Segment on last engagement. Anyone with no open or click in six to twelve months is dormant.",
              "Send that group one honest re-permission email asking if they still want it.",
              "Anyone who does not respond, stop mailing. Keep the record, drop the sends.",
              "Mail the engaged remainder as normal and watch placement recover over a few sends.",
            ],
          },
          {
            kind: "note",
            title: "This is a judgement call, not a rule",
            text: "Six months is right for a weekly newsletter and far too aggressive for a quarterly product update. Pick the window from your own sending cadence rather than from an article.",
          },
        ],
      },
      {
        heading: "7. You ramped volume too fast",
        blocks: [
          {
            kind: "p",
            text: "A domain that has never sent bulk mail suddenly sending to fifty thousand people looks exactly like a compromised account. Providers throttle or filter first and ask later. This is the one cause that is purely about pattern rather than about anything being wrong with your mail.",
          },
          {
            kind: "p",
            text: "Ramp over a week or two. Start with your most engaged contacts, because their opens are the positive signal that earns you room for the rest. Increase volume gradually rather than doubling each day, and keep an eye on placement as you go.",
          },
          {
            kind: "p",
            text: "The same applies when you move providers, even though your domain reputation follows you. The sending infrastructure is new to the receiver even when the domain is not.",
          },
        ],
      },
      {
        heading: "8. Bounces you never suppressed",
        blocks: [
          {
            kind: "p",
            text: "A hard bounce means the address does not exist. Sending to it again, and again the month after, is a clear signal that you are not maintaining your list, and repeated attempts to non-existent addresses at one provider are read as exactly that.",
          },
          {
            kind: "p",
            text: "Any decent tool suppresses hard bounces and complaints automatically. The danger is the re-import: exporting your list, cleaning it in a spreadsheet, and uploading it again quietly resurrects every address you had already suppressed. Import the suppression list first, always.",
          },
        ],
      },
      {
        heading: "Then, and only then, the content",
        blocks: [
          {
            kind: "p",
            text: "Content matters least, and the advice about it is mostly folklore. There is no list of forbidden words. What genuinely does hurt:",
          },
          {
            kind: "list",
            items: [
              "A single image with no text, which the filter cannot read and which looks like an attempt to hide something.",
              "Public link shorteners, which are heavily abused and carry other people's reputation.",
              "Links to a domain unrelated to the one you are sending from.",
              "A From name that does not match what the reader signed up to hear from.",
              "Sloppy HTML, or a message with no plain-text alternative.",
            ],
          },
          {
            kind: "p",
            text: "Write normally. If your mail is authenticated, wanted and sent to people who asked for it, the words are not what is holding you back.",
          },
        ],
      },
      {
        heading: "A short diagnosis table",
        blocks: [
          {
            kind: "table",
            caption: "Symptom to likely cause",
            head: ["What you are seeing", "Most likely cause", "Where to look"],
            rows: [
              ["Everything lands in spam, at every provider", "Authentication failing or unaligned", "Section 1"],
              ["Only Gmail filters you", "Complaint rate or engagement at Gmail specifically", "Sections 3 and 6"],
              ["It started after a list import", "Re-imported suppressed addresses, or a cold list", "Sections 5 and 8"],
              ["It started after a big send", "Volume ramp", "Section 7"],
              ["New domain, first campaign", "No sending history yet", "Section 7"],
              ["Gradual decline over months", "List going stale", "Section 6"],
            ],
          },
        ],
      },
    ],
    faqs: [
      {
        q: "Why do my emails go to spam all of a sudden?",
        a: "Something changed, and it is usually one of four things: a DNS change broke authentication, you imported a list, you sent a much larger volume than usual, or a campaign drew complaints. Check authentication headers on a test send first, because it is the quickest to confirm and the most common answer.",
      },
      {
        q: "Do spam trigger words really matter?",
        a: "Barely. Filters have been engagement-based for years, and word lists are a relic of the era before that. A message that is authenticated, wanted and opened will land whatever words it uses. A message that is none of those will not be saved by careful vocabulary.",
      },
      {
        q: "How long does it take to recover from spam placement?",
        a: "Typically a few weeks of consistent, well-received sending, assuming you fixed the cause. Reputation recovers in the direction of your recent behaviour, so a few small sends to engaged contacts do more than one large careful one. If authentication was the cause, recovery can be much quicker.",
      },
      {
        q: "Does switching email providers fix spam placement?",
        a: "Not on its own. Reputation attaches to your sending domain, so it travels with you. Switching helps only if the old provider's shared IP pool was the problem, which is rare and is not what most people are experiencing.",
      },
      {
        q: "Should marketing and transactional email use the same domain?",
        a: "They can, but a subdomain split is the safer pattern once volume grows, so a badly received campaign cannot drag your password resets down with it. There is a separate guide working through that trade-off.",
      },
    ],
    related: [
      "blog:spf-dkim-dmarc-explained",
      "blog:one-click-unsubscribe-rfc-8058",
      "blog:migrate-email-list-without-losing-deliverability",
      "page:/deliverability",
      "blog:transactional-and-marketing-one-domain",
      "feature:audiences",
    ],
  },

  // ------------------------------------------------- 9. soft opt-in (spoke)
  /*
    The consent cluster is a hub and spokes. The hub is gdpr-opt-in-vs-opt-out,
    which answers "opt-in or opt-out?" and keeps only a short soft opt-in section.
    This spoke owns the soft opt-in queries ("soft opt in gdpr", "soft opt in vs
    hard opt in", "pecr soft opt in") that Search Console shows the hub already
    ranking for, so the detail lives here and the hub links down to it.
  */
  {
    slug: "soft-opt-in-gdpr-pecr",
    title: "Soft opt-in under GDPR and PECR: when you can email customers without consent",
    published: "2026-11-29",
    updated: "2026-11-29",
    readMinutes: 9,
    topic: "Compliance",
    metaTitle: "Soft opt-in under GDPR and PECR: rules and examples",
    metaDescription:
      "The soft opt-in lets you email existing customers about similar products without consent. The four conditions, what counts as a sale, B2B, and the EU and UK differences.",
    keywords: [
      "soft opt in gdpr",
      "soft opt-in gdpr",
      "gdpr soft opt in",
      "soft opt in pecr",
      "soft opt in vs hard opt in",
      "soft opt in existing customers",
      "eprivacy article 13(2)",
      "pecr regulation 22",
    ],
    summary:
      "The soft opt-in lets you send marketing email to an existing customer without asking for consent first, but only about your own similar products, and only if you offered a way to refuse when you took their address and in every email since. It comes from the ePrivacy Directive and the UK's PECR, not from the GDPR.",
    keyTakeaways: [
      "Soft opt-in is an exception to the consent rule for marketing email. Source: ePrivacy Directive Article 13(2) in the EU, regulation 22(3) of PECR in the UK.",
      "Four conditions: you got the address through a sale (or, in the UK, negotiations for one), you market your own products, they are similar, and a free refusal is offered at collection and in every message.",
      "A newsletter signup is not a sale. Neither is a contest entry or a downloaded ebook. Those need ordinary (hard) opt-in.",
      "If you did not offer the refusal when you collected the address, you cannot rely on the soft opt-in for that person later.",
      "Each EU country implemented it in its own law, so the details vary. Germany reads \"sale\" strictly; the UK reads it a little wider.",
      "There is no soft opt-in for cookies. That is a different rule.",
      "This is a description of the rules, not legal advice.",
    ],
    sections: [
      {
        heading: "What the soft opt-in is",
        blocks: [
          {
            kind: "p",
            text: "Under EU law, marketing email needs prior consent (ePrivacy Directive Article 13(1)). The soft opt-in is the one standing exception. Article 13(2) says that where you obtain a customer's email address \"in the context of the sale of a product or a service\", you may use it for direct marketing \"of its own similar products or services\", provided the customer is \"clearly and distinctly\" given the opportunity to object, free of charge and easily, when the address is collected and in every message.",
          },
          {
            kind: "p",
            text: "The UK kept the same rule in the Privacy and Electronic Communications Regulations 2003 (PECR), regulation 22(3). The ICO's direct marketing guidance is where the term \"soft opt-in\" comes from, and the contrast term is hard opt-in: ordinary consent, where the person actively agreed.",
          },
          {
            kind: "p",
            text: "Note what the soft opt-in is not. It is not a GDPR lawful basis, and it does not replace the GDPR. It only answers the ePrivacy question of whether you need consent to send. You still need a lawful basis for the processing (usually legitimate interest, Article 6(1)(f), for this case), a privacy notice that mentions it, and you must stop the moment someone objects (Article 21(3)). [The hub guide on opt-in vs opt-out](/blog/gdpr-opt-in-vs-opt-out) explains how the two laws fit together.",
          },
          {
            kind: "note",
            title: "Not legal advice",
            text: "This is a plain-language description of the rules and how they map onto a SaaS signup and checkout. Your position depends on where you and your customers are and what you sell. Ask a lawyer about your specific case.",
          },
        ],
      },
      {
        heading: "The four conditions, one by one",
        blocks: [
          {
            kind: "table",
            caption: "Soft opt-in conditions, EU and UK wording",
            head: ["Condition", "EU (ePrivacy Art. 13(2))", "UK (PECR reg. 22(3))", "In practice"],
            rows: [
              [
                "How you got the address",
                "\"In the context of the sale of a product or a service\"",
                "\"In the course of the sale or negotiations for the sale\"",
                "A purchase. In the UK, also someone who actively asked about buying, such as requesting a quote",
              ],
              [
                "Whose products",
                "\"Its own\"",
                "\"That person's\"",
                "Only the business that collected the address. Not partners, not other group companies",
              ],
              [
                "Which products",
                "\"Similar products or services\"",
                "\"Similar products and services only\"",
                "Things a customer would reasonably expect to hear about given what they bought",
              ],
              [
                "Refusal",
                "Clearly offered, free and easy, at collection and in each message",
                "A simple means of refusing, at collection and in each message",
                "An opt-out box at checkout, and an unsubscribe link in every email",
              ],
            ],
          },
          {
            kind: "p",
            text: "**The sale.** The address has to come from a transaction with that person. A newsletter form, a webinar registration, a contest entry or a gated ebook is not a sale, so none of them can use the soft opt-in. The ICO reads the UK's \"negotiations for the sale\" as covering someone who actively expressed an interest in buying, such as asking for a quote. The EU text only says \"sale\", which leaves less room, and countries read it differently.",
          },
          {
            kind: "p",
            text: "**Your own products.** The exception belongs to the business that made the sale. You cannot pass the list to a sister company, and you cannot send a partner's offer under it, even to your own customers.",
          },
          {
            kind: "p",
            text: "**Similar products.** The test is what the customer would reasonably expect. Someone on your paid plan expects to hear about new features, a higher tier, or an add-on for the product they use. They do not expect marketing for an unrelated product your company also happens to sell.",
          },
          {
            kind: "p",
            text: "**The refusal, twice.** At the moment you collect the address, the customer has to be able to say no, and every message after that has to carry a working opt-out. Miss the first one and the exception never existed for that person. You cannot fix it by adding an unsubscribe link later.",
          },
        ],
      },
      {
        heading: "Examples for a SaaS company",
        blocks: [
          {
            kind: "table",
            head: ["Situation", "Soft opt-in?", "Why"],
            rows: [
              [
                "Paying customer, email about a new feature in the product they pay for",
                "Yes",
                "Sale, own product, similar, assuming a refusal was offered at checkout",
              ],
              [
                "Paying customer, offer to upgrade to a higher plan",
                "Yes",
                "Same product line, clearly similar",
              ],
              [
                "Paying customer, marketing for a different product your company launched",
                "Doubtful",
                "\"Similar\" is stretched. Ask for consent instead",
              ],
              [
                "Free trial user who never paid",
                "Grey zone",
                "Arguably negotiations for a sale in the UK. Under the EU text, much weaker",
              ],
              [
                "Free plan user, no intent to buy",
                "Usually no",
                "No sale and no negotiation. Ask for consent",
              ],
              [
                "Newsletter subscriber",
                "No",
                "Not a sale. They gave consent, which is the basis you rely on",
              ],
              [
                "Customer who unticked \"send me product news\" at checkout",
                "No",
                "They refused at collection. That ends it",
              ],
              [
                "Customer list shared with a partner for a co-marketing email",
                "No",
                "The exception covers your own products only",
              ],
            ],
          },
          {
            kind: "p",
            text: "Separate from all of this: emails about the account itself, such as receipts, password resets, security notices and changes to your terms, are not marketing and need no consent at all. They stop being exempt the moment you add a promotion to them. Keep service mail plain.",
          },
        ],
      },
      {
        heading: "B2B: where it gets country-specific",
        blocks: [
          {
            kind: "p",
            text: "The ePrivacy Directive protects natural persons and leaves it to each member state how far to protect businesses (Article 13(5)). The result is a patchwork.",
          },
          {
            kind: "list",
            items: [
              "UK: PECR's consent rule only applies to \"individual subscribers\" (people, sole traders and some partnerships). Emailing a corporate address needs no consent under PECR, but you must identify yourself and offer an opt-out, and UK GDPR still applies when the address names a person, like jane.smith@company.com.",
              "France: the CNIL allows marketing email to professionals without prior consent when the message relates to their job and they were told and can object. To consumers, it is consent or the soft opt-in.",
              "Germany: section 7 UWG makes no B2B exception. Marketing email to a business needs express consent or the strict German soft opt-in in section 7(3) UWG.",
            ],
          },
          {
            kind: "p",
            text: "If your customers are spread across Europe, the simplest safe rule is to treat business addresses like consumer ones. [Opt-in and opt-out email laws by country](/blog/email-opt-in-laws-by-country) has the full table.",
          },
        ],
      },
      {
        heading: "Where the EU and the UK differ",
        blocks: [
          {
            kind: "p",
            text: "Germany is the strictest common reading. Section 7(3) UWG implements the soft opt-in with four conditions that match the directive, and German courts read \"in connection with a sale\" as an actual sale. Combined with the burden of proof sitting on the sender, it is safer to treat German trial users as needing consent.",
          },
          {
            kind: "p",
            text: "The UK is a little wider through \"negotiations for the sale\". The Data (Use and Access) Act 2025 also adds a version of the soft opt-in for charities, for people who supported them or expressed interest. It is being brought into force in stages, so check the ICO's current guidance before relying on it.",
          },
          {
            kind: "p",
            text: "Elsewhere, the soft opt-in idea has cousins: Canada's CASL has implied consent for existing business relationships (a purchase in the last two years, an inquiry in the last six months), and Australia's Spam Act has inferred consent. They are similar in spirit and different in detail.",
          },
        ],
      },
      {
        heading: "How to set it up so it holds",
        blocks: [
          {
            kind: "steps",
            items: [
              "Add a refusal option at checkout, next to the purchase: \"We'll email you about features and plans related to your subscription. [ ] No thanks.\" The refusal has to be offered on the checkout or signup page itself, at the moment you take the address: an unticked \"No thanks\" box there works. A link in a later confirmation email is too late, and a sentence buried in the privacy policy does not count.",
              "Record which customers came in through a sale and when. That date is what the soft opt-in hangs on.",
              "Record anyone who refused at checkout as never mailable for marketing.",
              "Keep the content to your own similar products. When in doubt, ask for consent instead.",
              "Put a one-click unsubscribe in every marketing email, and act on it immediately.",
              "For everyone who is not a customer, use ordinary opt-in: an unticked box or a dedicated form, ideally confirmed by [double opt-in](/blog/gdpr-double-opt-in).",
            ],
          },
        ],
      },
      {
        heading: "How day3 handles it",
        blocks: [
          {
            kind: "p",
            text: "day3 keeps the two routes apart. Subscribers who come in through a [signup form](/features/signup-forms) go through double opt-in by default, which is hard opt-in with proof. Customers you email under the soft opt-in usually come from your own app, through the API or an import, and you can keep them in their own audience so the basis for each list is obvious.",
          },
          {
            kind: "p",
            text: "Every campaign carries a one-click unsubscribe (RFC 8058) and an unsubscribe link, which is the refusal-in-every-message condition. Topics let a customer stop promotions while keeping product updates. Unsubscribes go to a suppression list that a later import cannot undo, and transactional mail such as password resets keeps working after a marketing unsubscribe. day3 is EU-hosted; see [the GDPR page](/gdpr) and [day3 for EU companies](/for/eu-companies).",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "What is the soft opt-in under GDPR?",
        a: "Strictly it is not a GDPR rule. It comes from Article 13(2) of the ePrivacy Directive (regulation 22(3) of PECR in the UK). It lets you send marketing email to existing customers about your own similar products without asking for consent, provided you offered a free way to refuse when you collected the address and in every message.",
      },
      {
        q: "What is the difference between soft opt-in and hard opt-in?",
        a: "Hard opt-in is ordinary consent: the person actively agreed, for example by ticking an unticked box. Soft opt-in needs no consent but only works for existing customers, your own similar products, and with a refusal offered at collection and in every email.",
      },
      {
        q: "Does a free trial or free plan count as a sale for the soft opt-in?",
        a: "It is a grey zone. In the UK, a trial that is a step toward buying may fit \"negotiations for the sale\". The EU text only says \"sale\", and stricter countries such as Germany read that as an actual purchase. For free users with no intent to buy, ask for consent.",
      },
      {
        q: "Can I use the soft opt-in for newsletter subscribers?",
        a: "No. A newsletter signup is not a sale. Newsletter subscribers gave consent, and consent is the basis you rely on for them.",
      },
      {
        q: "Does the soft opt-in apply to B2B email?",
        a: "It depends on the country. The UK's PECR consent rule does not cover corporate subscribers at all. France allows job-relevant email to professionals with an opt-out. Germany makes no B2B exception. Treating business addresses like consumer ones is the safe default across the EU.",
      },
      {
        q: "Can I use the soft opt-in for SMS?",
        a: "Yes. The ePrivacy Directive and PECR define electronic mail to include text messages, so the same conditions apply. The refusal has to be offered for texts too, typically a STOP reply.",
      },
      {
        q: "Is there a soft opt-in for cookies?",
        a: "No. Cookies fall under a different rule, Article 5(3) of the ePrivacy Directive, which requires consent for non-essential cookies with an exemption for strictly necessary ones. The soft opt-in only covers marketing by email and text.",
      },
      {
        q: "What happens if I did not offer an opt-out when I collected the address?",
        a: "Then the soft opt-in does not apply to that person, and adding an unsubscribe link later does not cure it. You would need their consent before sending marketing email.",
      },
    ],
    related: [
      "blog:gdpr-opt-in-vs-opt-out",
      "blog:email-opt-in-laws-by-country",
      "blog:gdpr-double-opt-in",
      "blog:email-sms-consent-separate-checkboxes",
      "page:/gdpr",
      "for:eu-companies",
      "feature:signup-forms",
    ],
  },

  // ------------------------------------------- 10. laws by country (spoke)
  /*
    Owns the "opt in vs opt out" and "email marketing law opt-in" queries that are
    not specifically about the GDPR. One comparison table is the point of the page.
    Penalty figures are quoted as the statutes set them and phrased so they do
    not go stale when the FTC adjusts for inflation.
  */
  {
    slug: "email-opt-in-laws-by-country",
    title: "Opt-in and opt-out email laws by country: GDPR, PECR, CAN-SPAM, CASL",
    published: "2026-11-29",
    updated: "2026-11-29",
    readMinutes: 10,
    topic: "Compliance",
    metaTitle: "Opt-in vs opt-out email laws by country: GDPR, CAN-SPAM, CASL",
    metaDescription:
      "Which countries require opt-in for marketing email and which allow opt-out, in one table: the EU, Germany, France, the UK, the US, Canada and Australia, with unsubscribe deadlines.",
    keywords: [
      "opt in vs opt out",
      "opt-in vs opt-out email",
      "email marketing law opt-in",
      "opt out email law",
      "email opt in laws by country",
      "can-spam vs gdpr",
      "casl vs gdpr",
      "pecr email marketing",
    ],
    summary:
      "Most of the world requires opt-in for marketing email: the EU, the UK, Canada and Australia all want consent first, with an exception for existing customers. The United States is the big opt-out country: CAN-SPAM lets you email without consent as long as every message has a working unsubscribe. The rule that applies is usually the one where your recipient is, not where you are.",
    keyTakeaways: [
      "Opt-in means you need consent before the first marketing email. Opt-out means you can send until the person says stop.",
      "Opt-in: the EU (GDPR plus ePrivacy), the UK (PECR plus UK GDPR), Canada (CASL), Australia (Spam Act 2003).",
      "Opt-out: the United States (CAN-SPAM), with strict rules on honesty, a postal address and unsubscribes.",
      "Every one of them has an existing-customer route: soft opt-in, implied consent or inferred consent.",
      "Unsubscribe deadlines differ: 10 business days in the US and Canada, 5 working days in Australia, \"without undue delay\" in the EU. Gmail and Yahoo require 2 days from bulk senders everywhere.",
      "If your list spans countries, meet the strictest rule once rather than tracking each person's country: opt-in, double opt-in, one-click unsubscribe.",
      "This is a summary, not legal advice.",
    ],
    sections: [
      {
        heading: "Opt-in vs opt-out, defined",
        blocks: [
          {
            kind: "p",
            text: "An **opt-in** law says you may not send marketing email to someone until they agree. An **opt-out** law says you may send it, but must stop when they ask. Every law below also has rules that apply either way: say who you are, do not lie in the subject line, and include a way to unsubscribe that works.",
          },
          {
            kind: "p",
            text: "Two things trip people up. First, these laws cover marketing (commercial) email. Receipts, password resets and account notices are generally exempt from the consent rules, though not from honesty rules. Second, what matters is usually where the recipient is. A US company emailing people in Germany is subject to German rules for those people, and a Danish company emailing people in Canada is subject to CASL.",
          },
          {
            kind: "note",
            title: "Not legal advice",
            text: "This is a plain-language summary of each law's main rules for marketing email, checked against the statute and regulator guidance named in each row. Details change and exceptions exist. Ask a lawyer about your specific case.",
          },
        ],
      },
      {
        heading: "The comparison table",
        blocks: [
          {
            kind: "table",
            caption: "Marketing email rules by country",
            head: ["Where", "Law", "Model", "Existing customers", "Unsubscribe deadline", "Regulator"],
            rows: [
              [
                "EU",
                "GDPR + ePrivacy Directive Art. 13",
                "Opt-in",
                "Soft opt-in: own similar products, refusal offered at collection and every message",
                "Without undue delay",
                "National data protection and telecoms authorities",
              ],
              [
                "Germany",
                "UWG section 7, GDPR",
                "Opt-in, strictly read",
                "Soft opt-in under section 7(3) UWG, actual sale required",
                "Without undue delay",
                "Courts, on claims by competitors and consumer bodies; data protection authorities",
              ],
              [
                "France",
                "CPCE Art. L34-5, GDPR",
                "Opt-in for consumers; opt-out for job-relevant B2B",
                "Soft opt-in for similar products",
                "Without undue delay",
                "CNIL",
              ],
              [
                "United Kingdom",
                "PECR reg. 22 + UK GDPR",
                "Opt-in for individuals; corporate addresses exempt from consent",
                "Soft opt-in, including \"negotiations for the sale\"",
                "Without undue delay",
                "ICO",
              ],
              [
                "United States",
                "CAN-SPAM Act (15 U.S.C. 7701 onward)",
                "Opt-out",
                "No consent needed for anyone",
                "10 business days",
                "FTC",
              ],
              [
                "Canada",
                "CASL",
                "Opt-in (express or implied consent)",
                "Implied consent: purchase in last 2 years, inquiry in last 6 months",
                "10 business days",
                "CRTC",
              ],
              [
                "Australia",
                "Spam Act 2003",
                "Opt-in (express or inferred consent)",
                "Inferred consent from an existing relationship",
                "5 working days",
                "ACMA",
              ],
            ],
          },
        ],
      },
      {
        heading: "EU: GDPR plus ePrivacy",
        blocks: [
          {
            kind: "p",
            text: "Two laws work together. Article 13(1) of the ePrivacy Directive requires prior consent for marketing email; GDPR Article 4(11) defines consent as a clear affirmative action, and Recital 32 rules out pre-ticked boxes and silence. The exception is the soft opt-in in Article 13(2). [Opt-in vs opt-out under the GDPR](/blog/gdpr-opt-in-vs-opt-out) covers this with form examples, and [the soft opt-in guide](/blog/soft-opt-in-gdpr-pecr) covers the exception.",
          },
          {
            kind: "p",
            text: "Because ePrivacy is a directive, each country wrote its own version. Germany's section 7 UWG lets competitors and consumer associations sue, and courts expect the sender to prove consent, which in practice means double opt-in. France's CNIL allows marketing email to professionals without prior consent when it relates to their job and they can object. Fines under the GDPR reach 20 million euros or 4% of worldwide turnover, whichever is higher.",
          },
        ],
      },
      {
        heading: "United Kingdom: PECR and UK GDPR",
        blocks: [
          {
            kind: "p",
            text: "Since Brexit the UK runs its own copies: UK GDPR for consent and data, PECR regulation 22 for marketing email and texts. The rules match the EU closely, with two differences that matter. PECR's consent rule covers \"individual subscribers\" only, so emailing a limited company's address needs no consent (but still needs an opt-out and your identity). And the soft opt-in covers \"negotiations for the sale\", not only completed sales.",
          },
          {
            kind: "p",
            text: "The Data (Use and Access) Act 2025 changes PECR in stages, including raising maximum fines to UK GDPR levels and adding a soft opt-in for charities. Check the ICO's direct marketing guidance for what is in force when you read this.",
          },
        ],
      },
      {
        heading: "United States: CAN-SPAM",
        blocks: [
          {
            kind: "p",
            text: "CAN-SPAM is an opt-out law. You may send commercial email to anyone without consent, but each message must follow these rules (from the FTC's compliance guide):",
          },
          {
            kind: "list",
            items: [
              "No false or misleading header information. The From, To and Reply-To must identify you.",
              "No deceptive subject lines.",
              "Identify the message as an ad, unless the recipient opted in.",
              "Include a valid physical postal address.",
              "Tell people how to opt out, and make the mechanism work for at least 30 days after sending.",
              "Honour opt-outs within 10 business days. You cannot charge a fee or ask for more than an email address and preferences.",
              "You stay responsible when a vendor sends for you.",
            ],
          },
          {
            kind: "p",
            text: "Penalties run to more than $50,000 per violating email, adjusted for inflation each year. States cannot add a stricter opt-in rule for email, because CAN-SPAM pre-empts most state email laws. Texts are different: in the US they fall under the TCPA, which requires prior express written consent for marketing texts. [Email and SMS consent](/blog/email-sms-consent-separate-checkboxes) covers that.",
          },
        ],
      },
      {
        heading: "Canada: CASL",
        blocks: [
          {
            kind: "p",
            text: "Canada's Anti-Spam Legislation is among the strictest. Every commercial electronic message, email or text, sent to or opened in Canada needs consent, identification of the sender with contact details, and an unsubscribe that works for at least 60 days and is honoured within 10 business days.",
          },
          {
            kind: "list",
            items: [
              "Express consent: the person actively agreed. The request must say who is asking and why, and tell them they can withdraw. The CRTC does not accept pre-checked boxes as express consent. Express consent does not expire.",
              "Implied consent: an existing business relationship, meaning a purchase or contract in the last two years or an inquiry in the last six months. It expires at the end of that window.",
              "Penalties: up to C$1 million per violation for individuals and C$10 million for businesses.",
            ],
          },
        ],
      },
      {
        heading: "Australia: Spam Act 2003",
        blocks: [
          {
            kind: "p",
            text: "Australia requires consent, express or inferred, for commercial email and texts with an Australian link. Inferred consent comes from an existing business relationship or, narrowly, from an address published conspicuously with no statement refusing marketing. Every message must identify the sender and include an unsubscribe that is honoured within five working days. The ACMA enforces it.",
          },
        ],
      },
      {
        heading: "One list, many countries: what to actually do",
        blocks: [
          {
            kind: "p",
            text: "Tracking each subscriber's country and applying a different law to each is fragile. The simpler path is to meet the strictest common bar for everyone:",
          },
          {
            kind: "steps",
            items: [
              "Collect consent with an unticked box or a dedicated signup form. That satisfies the EU, UK, Canada and Australia, and is more than the US asks.",
              "Confirm it with [double opt-in](/blog/gdpr-double-opt-in). That carries the burden of proof in Germany and gives you a record everywhere.",
              "Record when, where and how consent was given. CASL and the GDPR both put the burden of proof on you.",
              "Put a postal address and one-click unsubscribe in every email. That covers CAN-SPAM, CASL and the Gmail and Yahoo bulk sender rules.",
              "Act on unsubscribes immediately. The shortest legal deadline is five working days and the mailbox providers ask for two.",
              "Use the existing-customer route only for real customers, your own similar products, and with a refusal offered at signup.",
            ],
          },
        ],
      },
      {
        heading: "How day3 handles it",
        blocks: [
          {
            kind: "p",
            text: "day3 is built to that strictest bar by default. [Signup forms](/features/signup-forms) use double opt-in unless you turn it off, and record when the person confirmed and the IP address they signed up from. Every campaign carries a one-click unsubscribe header and link, the footer carries your mailing address, and unsubscribes are suppressed immediately and survive re-imports.",
          },
          {
            kind: "p",
            text: "day3 is EU-hosted with EU sub-processors, which matters if your list includes Europeans. See [the GDPR page](/gdpr) and [day3 for EU companies](/for/eu-companies).",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "What is the difference between opt-in and opt-out email?",
        a: "Opt-in means you need the person's consent before the first marketing email. Opt-out means you can email them until they ask you to stop. The EU, UK, Canada and Australia are opt-in; the United States is opt-out under CAN-SPAM.",
      },
      {
        q: "Is email marketing opt-in or opt-out in the US?",
        a: "Opt-out. CAN-SPAM does not require consent for commercial email, but every message must have honest headers and subject lines, a physical postal address and a working unsubscribe, and opt-outs must be honoured within 10 business days.",
      },
      {
        q: "What is the law on opting out of email?",
        a: "Every major email law requires a working unsubscribe in marketing email. Deadlines: 10 business days under CAN-SPAM and CASL, 5 working days under Australia's Spam Act, and without undue delay under the GDPR. Gmail and Yahoo require bulk senders to honour unsubscribes within 2 days.",
      },
      {
        q: "Which law applies if I am in the US and my subscribers are in Europe?",
        a: "Generally the law where the recipient is. The GDPR applies to organisations outside the EU that offer goods or services to people in the EU (Article 3(2)), and national ePrivacy rules apply to marketing email sent to them. So European subscribers need opt-in even if you are a US company.",
      },
      {
        q: "Is CASL stricter than the GDPR?",
        a: "In some ways. CASL requires consent for all commercial electronic messages, including to businesses, and has fixed time limits on implied consent. The GDPR plus ePrivacy has a broader idea of consent and higher fines. Both put the burden of proving consent on the sender.",
      },
      {
        q: "Do these laws apply to transactional email?",
        a: "The consent rules generally do not. Receipts, password resets and account notices can be sent without marketing consent. Honesty rules, such as no misleading sender information, still apply, and adding promotions to a transactional email can turn it into marketing.",
      },
    ],
    related: [
      "blog:gdpr-opt-in-vs-opt-out",
      "blog:soft-opt-in-gdpr-pecr",
      "blog:gdpr-double-opt-in",
      "blog:email-sms-consent-separate-checkboxes",
      "blog:one-click-unsubscribe-rfc-8058",
      "page:/gdpr",
      "for:eu-companies",
    ],
  },

  // ---------------------------------------- 11. email and SMS consent (spoke)
  /*
    Written for a query Search Console shows us ranking 6.5 for, verbatim: "does
    eprivacy require separate opt in checkboxes for email and sms, and how do top
    platforms store per channel consent?" day3 sends email only, so the Day3
    section says that plainly and covers what it does for the email half.
    Platform field names are described from their public API docs, as examples
    of the pattern, not as endorsements.
  */
  {
    slug: "email-sms-consent-separate-checkboxes",
    title: "Email and SMS consent: separate checkboxes, and how to store consent per channel",
    published: "2026-11-29",
    updated: "2026-11-29",
    readMinutes: 8,
    topic: "Compliance",
    metaTitle: "Email and SMS consent: separate checkboxes and per-channel records",
    metaDescription:
      "Do you need separate opt-in checkboxes for email and SMS under the GDPR and ePrivacy? What the law says, what the EDPB expects, and a data model for per-channel consent.",
    keywords: [
      "separate consent email and sms",
      "email and sms opt in checkbox",
      "per channel consent",
      "eprivacy sms consent",
      "sms marketing consent gdpr",
      "store marketing consent per channel",
      "gdpr granular consent",
    ],
    summary:
      "The law does not literally say \"one checkbox per channel\", but in practice you need one. Consent has to be specific and informed, and people must be able to withdraw it for one channel without losing the other. A separate unticked box for email and for SMS, stored as separate consent records, is the clean way to do it.",
    keyTakeaways: [
      "In the EU and UK, marketing by email and by text are covered by the same rule: the ePrivacy Directive and PECR both define \"electronic mail\" to include SMS.",
      "Consent must be specific and informed (GDPR Article 4(11)). Someone who agreed to email did not agree to texts.",
      "The EDPB's consent guidelines (05/2020) expect granular consent: separate choices for separate purposes, not one box for everything.",
      "Withdrawal has to be as easy as consent (Article 7(3)), which means per channel: STOP for texts, unsubscribe for email.",
      "Store consent as one record per channel and purpose, with status, timestamp, source, wording and method. Never as a single \"marketing\" boolean.",
      "In the US, marketing texts need prior express written consent under the TCPA, a stricter bar than email. Separate boxes are effectively required there.",
      "This is a description of the rules, not legal advice.",
    ],
    sections: [
      {
        heading: "Do you need separate checkboxes?",
        blocks: [
          {
            kind: "p",
            text: "No law in the EU or UK says \"use one checkbox per channel\". But three requirements together get you there:",
          },
          {
            kind: "list",
            items: [
              "**Specific.** GDPR Article 4(11) requires consent to be specific. Agreeing to a newsletter by email is not agreeing to promotional texts to your phone.",
              "**Informed.** The person has to know what they are agreeing to. A box that says \"keep me updated\" next to both an email field and a phone field does not tell them which channels you will use.",
              "**Easy to withdraw.** Article 7(3) requires withdrawal to be as easy as giving consent. If one box covered both channels, a person who replies STOP to a text should not lose email they still want, and you need records that can tell the two apart.",
            ],
          },
          {
            kind: "p",
            text: "The EDPB's Guidelines 05/2020 on consent make the same point under \"granularity\": where you ask for consent for several things, people should be free to choose which ones they accept. One combined box can be defended only if the wording names both channels and you will always use them together. Separate unticked boxes remove the argument entirely.",
          },
          {
            kind: "note",
            title: "Not legal advice",
            text: "This describes the rules and a common way to model them. Your obligations depend on where your customers are and what you send. Ask a lawyer about your specific case.",
          },
        ],
      },
      {
        heading: "Same law, two channels",
        blocks: [
          {
            kind: "p",
            text: "In the EU, the ePrivacy Directive defines \"electronic mail\" in Article 2(h) as any text, voice, sound or image message sent over a public network that can be stored until the recipient collects it. Recital 40 names SMS explicitly. So Article 13, the consent rule for marketing, covers email and texts alike, and the soft opt-in covers both. The UK's PECR uses the same definition.",
          },
          {
            kind: "p",
            text: "That means the legal standard is the same for both channels. What differs is the data and the expectation: a phone number is a different piece of personal data, texts feel more intrusive, and the person may well want one and not the other. Elsewhere the rules split further: Canada's CASL covers both with the same consent rules, while in the US email falls under CAN-SPAM (opt-out) and texts under the TCPA (prior express written consent).",
          },
          {
            kind: "table",
            caption: "Consent for marketing email vs marketing SMS",
            head: ["", "Email", "SMS"],
            rows: [
              ["EU", "Consent, or soft opt-in (ePrivacy Art. 13)", "Same rule: consent, or soft opt-in"],
              ["UK", "Consent, or soft opt-in (PECR reg. 22)", "Same rule: consent, or soft opt-in"],
              ["US", "No consent needed (CAN-SPAM), opt-out required", "Prior express written consent (TCPA), not a condition of purchase"],
              ["Canada", "Express or implied consent (CASL)", "Same rule"],
              ["How people withdraw", "Unsubscribe link and one-click header", "Reply STOP"],
            ],
          },
        ],
      },
      {
        heading: "What the form should look like",
        blocks: [
          {
            kind: "code",
            caption: "Two channels, two unticked boxes",
            code: "Email   [ you@company.com     ]\nMobile  [ +45 12 34 56 78      ]  (optional)\n\n[ ] Email me product news and offers. Unsubscribe any time.\n[ ] Text me offers and reminders. Reply STOP to opt out.\n    Message frequency varies. Message and data rates may apply.\n\n[ Create account ]",
          },
          {
            kind: "list",
            items: [
              "Both boxes load empty. A pre-ticked box is not consent (Recital 32, Planet49).",
              "Each box names its channel and how to leave it.",
              "Neither is a condition of creating the account.",
              "The phone field being filled in is not consent to texts. Only the box is.",
              "The second line under the SMS box is the kind of disclosure US carrier guidelines (CTIA) expect for text programmes.",
            ],
          },
          {
            kind: "p",
            text: "If you also send different kinds of email, such as product updates and promotions, the same logic applies within the channel. You do not always need a box per topic at signup, but you do need a way for people to leave one kind without leaving all of them.",
          },
        ],
      },
      {
        heading: "How to store per-channel consent",
        blocks: [
          {
            kind: "p",
            text: "The common mistake is a single `marketing_opt_in` boolean on the user. It cannot say which channel was agreed to, when, or on what wording, and it cannot record a withdrawal from one channel only. Model consent as one record per person, channel and purpose instead:",
          },
          {
            kind: "table",
            caption: "A per-channel consent record",
            head: ["Field", "Example", "Why"],
            rows: [
              ["channel", "email | sms", "Consent is per channel"],
              ["purpose", "marketing | product_updates", "Consent is per purpose (EDPB granularity)"],
              ["status", "granted | withdrawn | refused", "Keep refusals and withdrawals, do not delete them"],
              ["basis", "consent | soft_opt_in", "Which rule you are relying on"],
              ["captured_at", "2026-11-29T10:14:03Z", "When, for Article 7(1) proof"],
              ["source", "checkout form, signup form id", "Where"],
              ["wording_version", "checkout-v3", "Points at the exact text shown, stored separately with its dates"],
              ["method", "checkbox, double opt-in, keyword", "How the affirmative action happened"],
              ["confirmed_at", "2026-11-29T10:16:41Z", "Double opt-in click or SMS confirmation reply"],
              ["ip / user_agent", "203.0.113.7", "Corroborating detail"],
              ["withdrawn_at", "null", "When they left, and through which channel"],
            ],
          },
          {
            kind: "code",
            caption: "The same person, two channels, two states",
            code: "[\n  { \"channel\": \"email\", \"purpose\": \"marketing\", \"status\": \"granted\",\n    \"basis\": \"consent\", \"method\": \"double_opt_in\",\n    \"captured_at\": \"2026-11-29T10:14:03Z\", \"confirmed_at\": \"2026-11-29T10:16:41Z\",\n    \"source\": \"form:pricing-page\", \"wording_version\": \"newsletter-v2\" },\n  { \"channel\": \"sms\", \"purpose\": \"marketing\", \"status\": \"withdrawn\",\n    \"basis\": \"consent\", \"method\": \"checkbox\",\n    \"captured_at\": \"2026-11-29T10:14:03Z\", \"withdrawn_at\": \"2027-01-08T19:02:10Z\",\n    \"source\": \"form:pricing-page\", \"wording_version\": \"sms-v1\" }\n]",
          },
          {
            kind: "p",
            text: "Append rather than overwrite. A history of changes is better evidence than a current state, and it answers \"were we allowed to send on 3 January?\" directly.",
          },
        ],
      },
      {
        heading: "How the big platforms model it",
        blocks: [
          {
            kind: "p",
            text: "The platforms that handle both channels split them the same way. Shopify's Admin API, for example, gives a customer separate `emailMarketingConsent` and `smsMarketingConsent` objects, each with its own state, opt-in level (single or confirmed) and timestamp. Klaviyo's profile API separates email and SMS marketing subscriptions in the same way, each with its own consent status and timestamp.",
          },
          {
            kind: "p",
            text: "The pattern to copy is not any one vendor's field names but the shape: consent is a property of the channel, not of the person, and each channel carries its own status, time and method. If you move between tools, export each channel's consent separately and import it into the matching field, never into a single combined flag.",
          },
        ],
      },
      {
        heading: "How day3 handles it",
        blocks: [
          {
            kind: "p",
            text: "day3 sends email only, so it holds the email half of this picture. Your SMS consent belongs in your SMS tool, and an SMS-only consent should never be imported as an email subscriber.",
          },
          {
            kind: "p",
            text: "For email, [signup forms](/features/signup-forms) use double opt-in by default and record the form, the signup and confirmation times, and the IP address they signed up from. Topics split email by purpose: a topic can be opt-in or opt-out, and the unsubscribe page lets someone stop one topic without leaving everything. Unsubscribes are suppressed immediately and survive re-imports. Forms can collect a phone number as a custom field, but a phone field is not SMS consent; if you want texts, add your own SMS checkbox and record it in your SMS tool. See [the GDPR page](/gdpr) and [day3 for EU companies](/for/eu-companies).",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "Does ePrivacy require separate opt-in checkboxes for email and SMS?",
        a: "Not in so many words. But ePrivacy relies on the GDPR's definition of consent, which must be specific and informed, and withdrawal must be easy. Agreeing to email is not agreeing to texts. A separate unticked box per channel is the clearest way to meet those rules and is what regulators' granularity guidance points to.",
      },
      {
        q: "Does the GDPR cover SMS marketing?",
        a: "Yes, together with the ePrivacy Directive, which defines electronic mail to include text messages. Marketing texts need consent or the soft opt-in, the same as marketing email, and the phone number is personal data under the GDPR.",
      },
      {
        q: "How should I store consent for each channel?",
        a: "As one record per person, channel and purpose, with status, basis, timestamp, source, wording version, method, confirmation time and withdrawal time. Append changes rather than overwriting, so you can show what the status was on any given date.",
      },
      {
        q: "If someone replies STOP to a text, do I have to stop email too?",
        a: "Not if they agreed to email separately. A STOP reply withdraws consent for texts. That is exactly why per-channel consent records matter: with a single flag you cannot honour one without wrongly ending the other.",
      },
      {
        q: "What are the US rules for SMS marketing consent?",
        a: "Marketing texts generally need prior express written consent under the TCPA, which cannot be a condition of purchase. Opt-out requests must be honoured by any reasonable means, and carriers expect clear disclosures and STOP handling. Email in the US is opt-out under CAN-SPAM, so the two channels need different records.",
      },
      {
        q: "Is a phone number field on a form consent to receive texts?",
        a: "No. Giving a phone number is not a clear affirmative action to receive marketing texts. You need a separate, unticked box that names texts, or another clear statement of consent.",
      },
    ],
    related: [
      "blog:gdpr-opt-in-vs-opt-out",
      "blog:email-opt-in-laws-by-country",
      "blog:soft-opt-in-gdpr-pecr",
      "blog:gdpr-double-opt-in",
      "page:/gdpr",
      "for:eu-companies",
      "feature:signup-forms",
    ],
  },

  // ------------------------------------------- 12. idempotent sending (eng)
  /*
    The engineering post written for the Show HN (Docs/GROWTH-PLAN.md, week 2).
    Every mechanism here is read off the app repo, not described from memory:
    AGENTS.md hard rules 1 and 2, docs/delivery-resilience.md, the claim and the
    attempt stamp in src/queue/handlers/send-batch.ts, failStuckRecipients and
    sweepTransactionalEmails in src/queue/cron.ts, mapSesError in
    src/email/ses.ts, src/api/v1/idempotency.ts, and the pacer and daily budget
    in src/email/send-rate.ts and send-budget.ts. If any of those change, this
    post changes with them.
  */
  {
    slug: "idempotent-email-sending-postgres-job-queue",
    title: "Never send an email twice: idempotent sending with Postgres and a job queue",
    published: "2026-11-29",
    updated: "2026-11-29",
    readMinutes: 10,
    topic: "Engineering",
    metaTitle: "Idempotent email sending with Postgres, SKIP LOCKED and BullMQ",
    metaDescription:
      "How day3 avoids duplicate emails: a Postgres status ledger, an atomic claim with FOR UPDATE SKIP LOCKED, an attempt stamp, and ambiguous SES errors that never retry.",
    keywords: [
      "idempotent email sending",
      "exactly once email delivery",
      "bullmq idempotency",
      "postgres job queue skip locked",
      "for update skip locked",
      "prevent duplicate emails",
      "aws ses retry duplicate email",
    ],
    summary:
      "A job queue delivers at least once. An email cannot be unsent. This is how day3 sits between those two facts: Postgres keeps a status row per email, workers claim rows atomically, and any failure where we cannot tell whether the mail left is final instead of retried.",
    keyTakeaways: [
      "Exactly-once delivery across a network is not on offer. What you can build is at most one attempt per ledger row, plus automatic recovery for everything provably unsent.",
      "Postgres is the source of truth. Queue messages carry IDs only, so a retried or duplicated message re-reads state instead of replaying content.",
      "Rows are claimed in one statement: `UPDATE ... WHERE id IN (SELECT ... LIMIT n FOR UPDATE SKIP LOCKED)`. A retried job only sees rows still `pending`, and parallel lanes get disjoint slices.",
      "Each row is stamped `attempted_at` immediately before the provider call. After a crash, the stamp separates \"never tried\" (safe to retry) from \"may have left\" (never retried).",
      "SES errors are sorted by one question: did the request provably never reach SES? Only connection-phase failures and explicit refusals retry. Timeouts, resets and 5xx responses are terminal.",
      "The cost: a crash or an ambiguous error can leave a recipient with zero emails instead of two. At most one recipient per lane per crash, and the row says so.",
    ],
    sections: [
      {
        heading: "Queues retry. Emails can't be taken back.",
        blocks: [
          {
            kind: "p",
            text: "day3 sends campaign, automation and transactional mail from a Node worker that drains a BullMQ queue in Redis. BullMQ, like most job queues, delivers at least once. A job that throws is retried with exponential backoff (5, 10, 20, 40 and 80 seconds, five attempts by default). A job whose worker stops renewing its lock is treated as stalled and handed out again. For most work that is what you want. For email it is a hazard, because the send is not idempotent: SES `SendEmail` takes no idempotency token, so calling it twice sends two emails.",
          },
          {
            kind: "p",
            text: "So \"exactly once\" is not available end to end. If the process dies after SES accepted a message but before we wrote that down, nothing on our side can know for sure whether the email left. What we can promise is narrower: each email is attempted at most once, and every failure where we can prove nothing was sent recovers on its own.",
          },
          {
            kind: "p",
            text: "The codebase states it as hard rule number one: a retried message must never duplicate an email send. A late email is recoverable. A duplicate password reset, or a newsletter that lands twice, is not.",
          },
        ],
      },
      {
        heading: "Postgres holds the state, the queue holds IDs",
        blocks: [
          {
            kind: "p",
            text: "Every email day3 intends to send is a row before it is a job. Campaign and automation sends live in `campaign_recipients`, one row per recipient, with a unique index on `(campaign_id, email)`. Transactional mail lives in `transactional_emails`. The `status` column on those rows is the ledger: `pending` (or `queued`), then `sending`, then `sent`, `failed` or `skipped`.",
          },
          {
            kind: "p",
            text: "Queue messages carry identifiers and nothing else. The worker validates each one against a Zod schema before dispatch, because job data crosses a trust boundary: an older producer, an operator replay, a hand-written message.",
          },
          {
            kind: "code",
            caption: "The two send messages, from src/queue/messages.ts (simplified)",
            code: "z.object({\n  type: z.literal(\"send_campaign_batch\"),\n  campaignId: id,\n  accountId: id,\n  batchSize: z.number(),\n}),\nz.object({ type: z.literal(\"send_transactional\"), emailId: id, accountId: id }),",
          },
          {
            kind: "p",
            text: "This is what makes a duplicate message harmless. A job never says \"send this email to this address\". It says \"go and look at campaign X\". If X is no longer in status `sending`, the handler logs the message as stale and returns. If it is, the handler asks Postgres which rows are still unsent, and works on those only.",
          },
        ],
      },
      {
        heading: "Claiming rows: one UPDATE with SKIP LOCKED",
        blocks: [
          {
            kind: "p",
            text: "A batch job does not read pending rows and then send them. It flips them to `sending` and gets them back in the same statement, so no other worker can slip in between the read and the claim.",
          },
          {
            kind: "code",
            caption: "The claim, as SQL (the code builds it with Drizzle)",
            code: "UPDATE campaign_recipients\nSET status = 'sending', locked_at = $now, attempted_at = NULL\nWHERE id IN (\n  SELECT id FROM campaign_recipients\n  WHERE campaign_id = $campaign AND status = 'pending'\n  LIMIT $n\n  FOR UPDATE SKIP LOCKED\n)\nRETURNING *;",
          },
          {
            kind: "p",
            text: "Three parts do the work:",
          },
          {
            kind: "list",
            items: [
              "**The status filter.** A retried job runs the same statement and can only see rows that are still `pending`. Rows an earlier attempt already sent, or is still sending, are invisible to it.",
              "**FOR UPDATE SKIP LOCKED.** day3 fans a campaign out to 8 lanes by default, each a self-chaining batch job of 100 recipients. When two lanes claim at the same moment, the inner SELECT locks the rows it picks and the other lane skips them instead of waiting. Each lane gets a disjoint slice and nobody blocks.",
              "**RETURNING.** The worker sends exactly the rows the database handed back, never a list it computed earlier.",
            ],
          },
          {
            kind: "p",
            text: "There is no `ORDER BY`. Every recipient of a campaign is inserted with the same `created_at`, so ordering bought nothing and made Postgres sort the remaining pending rows on every claim.",
          },
          {
            kind: "p",
            text: "Before claiming, the batch reserves monthly quota in one conditional statement that caps at the limit (`LEAST(count + n, limit)`). Two workers reading a nearly exhausted account split the remaining headroom instead of both taking it. Whatever slice the batch could not fill with real rows is released afterwards.",
          },
        ],
      },
      {
        heading: "Stamping the attempt before the call",
        blocks: [
          {
            kind: "p",
            text: "Claiming solves retries. It does not solve crashes. If the worker is killed with 100 rows in `sending`, which of them went out?",
          },
          {
            kind: "p",
            text: "Without more information the safe answer is \"any of them\", and an earlier version of day3 acted on exactly that: a crash failed every claimed row, up to 8 lanes times 100 recipients. Now each lane sends serially and writes one more thing right before each provider call.",
          },
          {
            kind: "code",
            caption: "From src/queue/handlers/send-batch.ts (simplified)",
            code: "const stamped = await db\n  .update(campaignRecipients)\n  .set({ attemptedAt: nowIso() })\n  .where(and(\n    eq(campaignRecipients.id, recipient.id),\n    eq(campaignRecipients.status, \"sending\"),\n  ))\n  .returning({ id: campaignRecipients.id });\n\nif (stamped.length === 0) continue; // no longer ours: do not send\n\nconst result = await emailProvider.send({ /* ... */ });",
          },
          {
            kind: "p",
            text: "The guard on `status = 'sending'` matters as much as the stamp. If the batch stalled long enough for the recovery sweep to take the row, the update returns nothing and the email is not sent. The ledger and the mailbox can disagree, but never in the direction that produces a duplicate.",
          },
          {
            kind: "p",
            text: "After a crash, a row in `sending` without `attempted_at` provably never reached SES. A row with it may have. Because each lane sends one recipient at a time, at most one row per lane can be in the second state.",
          },
        ],
      },
      {
        heading: "Sorting SES errors: provably unsent, or maybe sent",
        blocks: [
          {
            kind: "p",
            text: "One question decides what happens to every error: did this request provably never reach SES? Only a yes allows a retry.",
          },
          {
            kind: "p",
            text: "The first place this shows up is the AWS SDK. Its default retry policy (three attempts) re-sends when a response is lost after SES accepted the message, and that duplicate would never appear in our ledger. So the SES client runs with `maxAttempts: 1`, a 3-second connection timeout and a 15-second request timeout. Retry policy lives in the send handler, where the ledger can see it.",
          },
          {
            kind: "code",
            caption: "Error classification, from src/email/ses.ts (simplified)",
            code: "const UNSENT_NETWORK_CODES = new Set([\n  \"ECONNREFUSED\", \"ENOTFOUND\", \"EAI_AGAIN\", \"EHOSTUNREACH\", \"ENETUNREACH\",\n]);\n\n// No HTTP status and a never-connected code: the request never left this host.\nif (httpStatus === undefined && UNSENT_NETWORK_CODES.has(code)) {\n  return { status: \"transient\" };\n}\n\nswitch (name) {\n  case \"TooManyRequestsException\":\n  case \"LimitExceededException\":\n    return { status: \"rate_limited\" }; // SES refused before sending\n  case \"MessageRejected\":\n    return { status: \"failed\" };       // SES said no to this message\n  default:\n    // TimeoutError, ECONNRESET, any 5xx: the email may already be queued at SES.\n    return { status: \"failed\" };\n}",
          },
          {
            kind: "table",
            caption: "What each outcome does to the batch",
            head: ["Outcome", "Example", "What happens"],
            rows: [
              [
                "transient",
                "DNS failure, connection refused",
                "This row and the rest of the batch go back to `pending`. The job throws and BullMQ retries it with backoff.",
              ],
              [
                "rate_limited",
                "SES throttle, daily quota, sending paused",
                "The remainder goes back to `pending`, the campaign pauses with a machine-readable code, and the sweep resumes it.",
              ],
              [
                "failed",
                "Timeout, connection reset, 5xx, rejected message",
                "Terminal for this one recipient. Never retried.",
              ],
            ],
          },
          {
            kind: "p",
            text: "Failing recipients one by one would burn a whole audience if the cause is global, such as a missing configuration set. So a circuit breaker pauses the campaign after 10 consecutive identical failures and hands the untouched rows back to `pending`.",
          },
        ],
      },
      {
        heading: "The sweep that cleans up after a crash",
        blocks: [
          {
            kind: "p",
            text: "A cron sweep runs every 15 minutes. One of its jobs is rows stuck in `sending` whose `locked_at` is more than 15 minutes old. Live batches re-stamp `locked_at` every 5 minutes, so a slow batch is never mistaken for a dead one.",
          },
          {
            kind: "code",
            caption: "The stuck-row rule, from src/queue/cron.ts, as SQL",
            code: "UPDATE campaign_recipients\nSET status = 'failed', error = 'send attempt did not complete (stuck lock)'\nWHERE status = 'sending' AND locked_at < $cutoff\n  AND attempted_at IS NOT NULL;\n\nUPDATE campaign_recipients\nSET status = 'pending', locked_at = NULL, attempted_at = NULL\nWHERE status = 'sending' AND locked_at < $cutoff\n  AND attempted_at IS NULL;",
          },
          {
            kind: "p",
            text: "The same sweep then finds a campaign with pending rows and nothing in flight, and fans it out again at full lane width. The quota held for every stuck row is released. The one attempted row per lane may in fact have been delivered, so the usage counter can under-count by that much per crash. We take that over charging twice.",
          },
          {
            kind: "p",
            text: "Transactional mail follows the same rule. A row stuck in `sending` is failed. A row still `queued` with no live job is re-enqueued, which is safe because the handler's claim (`queued` to `sending`) turns a duplicate job into a no-op. A row still queued after 6 hours is failed loudly instead of delivered very late.",
          },
        ],
      },
      {
        heading: "The failure modes, one by one",
        blocks: [
          {
            kind: "table",
            caption: "What each failure costs a recipient",
            head: ["Failure", "What the system does", "Worst case"],
            rows: [
              [
                "Worker killed mid-batch (OOM, reboot)",
                "After 15 minutes, unattempted rows return to `pending` and the campaign fans out again. The attempted row is failed.",
                "One recipient per lane gets nothing. Nobody gets two.",
              ],
              [
                "BullMQ retries a job that half ran",
                "The retry claims only rows still `pending`.",
                "Nothing.",
              ],
              [
                "The same job is enqueued twice",
                "Both run the claim. SKIP LOCKED gives them disjoint rows, so they behave as two lanes. A job for a campaign no longer `sending` drops itself.",
                "Nothing.",
              ],
              [
                "Recipient generation runs twice",
                "Inserts use `ON CONFLICT DO NOTHING` against the unique `(campaign_id, email)` index, and only the run that flips the campaign to `sending` fans out lanes.",
                "Nothing.",
              ],
              [
                "Timeout after SES accepted the message",
                "Classified as ambiguous. The row is `failed` and never retried.",
                "Zero emails, where one may actually have arrived.",
              ],
              [
                "Connection never established",
                "Rows back to `pending`, job retried with backoff.",
                "A delay of seconds.",
              ],
              [
                "Deploy (SIGTERM)",
                "The batch stops between recipients and hands the remainder back to `pending`.",
                "A pause of a few seconds.",
              ],
              [
                "Redis restarts empty",
                "Every row is still in Postgres. The sweep re-enqueues stranded transactional rows and re-fans stalled campaigns.",
                "Up to 15 minutes late.",
              ],
            ],
          },
        ],
      },
      {
        heading: "The API path: an Idempotency-Key, claimed first",
        blocks: [
          {
            kind: "p",
            text: "`POST /v1/emails` has one failure mode the worker does not: the client's own retry. A request times out on the client side, the client sends it again, and both copies arrive.",
          },
          {
            kind: "p",
            text: "The `Idempotency-Key` header is handled with a claim too. Before the handler runs, a row goes into `idempotency_keys` under a unique index on account, endpoint and key. The loser of a race gets a 409 while the winner is in progress, and a replay of the stored response once it has finished. The same key with a different body is rejected. The email row and the completed claim are written in one transaction, so a crash leaves either no email (the retry runs again) or a stored response (the retry replays). Never an email the caller was told nothing about.",
          },
          {
            kind: "p",
            text: "The row is committed before the job is enqueued. If Redis is unreachable at that moment, the caller still gets a 200 with status `queued`, and the sweep enqueues the job later. Delayed, never lost, never duplicated.",
          },
        ],
      },
      {
        heading: "Pacing and the shared daily ceiling",
        blocks: [
          {
            kind: "p",
            text: "Two more limits sit between the ledger and SES. Both push back through the paths that already exist instead of adding new ones.",
          },
          {
            kind: "list",
            items: [
              "**Per-second rate.** SES limits the AWS account to a number of sends per second. Every send goes through a GCRA limiter held in Redis and wrapped around the provider, so campaign lanes, transactional sends and form confirmations all draw from one budget. It targets 90% of the rate SES reports, re-read hourly because AWS raises it as reputation builds. If Redis does not answer within 2 seconds, it fails open and sends unpaced.",
              "**24-hour ceiling.** SES also caps the account per rolling 24 hours, and that cliff would stop every customer at once. A daily budget holds back the larger of 500 emails or 2% of the ceiling for transactional mail, and refuses campaign and automation sends that would eat into it. Transactional is never refused here, because someone is waiting for that signup confirmation.",
            ],
          },
          {
            kind: "p",
            text: "The budget's refusal reuses the exact `rate_limited` result SES returns for its own daily limit. The send handler needs no new branch: the batch goes back to `pending`, the campaign pauses with `daily_limit`, and the sweep resumes it once there is real headroom. A refusal is always provably unsent, which is the only kind of outcome allowed to retry.",
          },
        ],
      },
      {
        heading: "The trade-off, stated plainly",
        blocks: [
          {
            kind: "p",
            text: "This design picks a side. When we cannot tell whether an email left, the recipient may get zero copies instead of two. That is a real cost. It is the right one for three reasons.",
          },
          {
            kind: "list",
            items: [
              "**A duplicate cannot be repaired.** Two password resets, two receipts or the same newsletter twice is visible to the recipient and to the mailbox provider. Duplicates draw complaints, and complaint rate is the number that gets a sender filtered.",
              "**A missing email can be.** A failed row is visible. Over the API, `GET /v1/emails/{id}` returns `failed` and the caller can resend deliberately. In a campaign, the recipient list shows the reason \"send attempt did not complete\".",
              "**The cost is bounded.** Ambiguous errors are rare, and a crash costs at most one recipient per lane: 8 at the default settings, against a claimed batch that could otherwise be 800.",
            ],
          },
          {
            kind: "p",
            text: "The other honest caveat: `failed` can be wrong in the opposite direction. A row failed after a timeout may belong to an email SES did deliver. The status means \"we will not retry this\", not \"this definitely did not arrive\".",
          },
        ],
      },
      {
        heading: "Where day3 fits",
        blocks: [
          {
            kind: "p",
            text:
              "If you are building this yourself, the pattern is small: a status row per email, an atomic claim, a stamp before the side effect, and an error classifier that asks one question. If you would rather not, day3 is that pipeline with campaigns, automations and transactional mail on top, billed by emails sent from " +
              firstTier.price +
              "/mo. [The API](/features/api) takes an `Idempotency-Key` on every send, and [deliverability](/deliverability) covers what happens after the email leaves.",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "Is exactly-once email delivery possible?",
        a: "Not end to end. Sending an email is a call to a remote service, and if the response is lost you cannot know whether it was accepted. SES SendEmail takes no idempotency token. What you can guarantee is at most one attempt per email record, plus automatic retries for every failure where the request provably never arrived.",
      },
      {
        q: "Does BullMQ guarantee a job runs only once?",
        a: "No. BullMQ delivers at least once: failed jobs are retried, and a job whose worker stops renewing its lock is treated as stalled and run again. A custom job id can stop the same job being added twice, but it cannot stop a job running twice. Idempotency has to live in the handler, which is why day3 keys every send on a Postgres status row.",
      },
      {
        q: "Why use FOR UPDATE SKIP LOCKED for a Postgres job queue?",
        a: "It lets several workers claim work from the same table at once without blocking each other or picking the same rows. Each worker locks the rows its subquery selects, and the others skip locked rows instead of waiting. With a status filter in the same UPDATE, a claimed row can never be claimed again.",
      },
      {
        q: "Why not retry a timeout from SES?",
        a: "Because a timeout after the request was written tells you nothing about whether SES accepted it, and a retry would send a duplicate whenever it had. day3 only retries errors that prove the request never left, such as a refused connection or a DNS failure, and refusals where SES says it did not send, such as a throttle.",
      },
      {
        q: "How many emails can a worker crash cost?",
        a: "At most one recipient per send lane, because each lane sends serially and stamps every row right before its provider call. With the default 8 lanes that is 8 recipients, marked failed with the reason \"send attempt did not complete\". Every other claimed row returns to pending and goes out after the next sweep.",
      },
      {
        q: "What does an Idempotency-Key do on POST /v1/emails?",
        a: "It makes a client retry safe. The key is claimed in Postgres before the request is processed, so two requests with the same key produce one email. The second gets a 409 while the first is in progress, then a replay of the original response for 24 hours.",
      },
    ],
    related: [
      "feature:api",
      "page:/deliverability",
      "docs:emails",
      "for:saas",
      "for:indie-developers",
      "blog:transactional-and-marketing-one-domain",
    ],
  },

  // --------------------------------------------- 13. January switch checklist
  /*
    Seasonal: written for teams reviewing tool budgets at the turn of the year.
    Dated today rather than late December on purpose: posts have no scheduling,
    so a future date would show on a live page and put a future lastmod in the
    sitemap, which is the unreliable-lastmod problem app/sitemap.ts exists to
    avoid. day3 facts come from the app repo's PRODUCT.md (section 10) and
    docs/imports.md, which are newer than this repo's Docs/PRODUCT.md on CSV
    status handling and provider imports; the ramp numbers are RAMP_TIERS in
    src/services/send-ramp.ts.
  */
  {
    slug: "switching-email-tools-january-checklist",
    title: "Switching email tools in January: a checklist",
    published: "2026-11-29",
    updated: "2026-11-29",
    readMinutes: 9,
    topic: "Migration",
    metaTitle: "Switching email marketing tools in January: a checklist",
    metaDescription:
      "Moving providers at the new year? Export consent records and suppressions, keep your domain, ramp volume, rebuild templates and flows, and keep the old account a month.",
    keywords: [
      "switch email marketing provider",
      "email migration checklist",
      "change email provider",
      "export email list with consent",
      "email suppression list migration",
      "email warm up new provider",
      "email tool budget review",
    ],
    summary:
      "January is when tool budgets get reviewed and annual plans renew, so it is when teams switch email providers. A clean switch is two to four weeks of work plus a month of overlap. This is the checklist, in order, including the parts people forget: consent records, the suppression list, and the old account's unsubscribe links.",
    keyTakeaways: [
      "Start before the renewal date, not after it. The work takes two to four weeks, and the old account should stay open for a month after cutover.",
      "Export contacts with their status, consent records and custom fields, plus a separate file of bounces, complaints and unsubscribes.",
      "Load the suppression list into the new tool before any contacts, and make sure unsubscribed people arrive as unsubscribed.",
      "Keep your sending domain. Add the new provider's DKIM and SPF next to the old ones and leave DMARC alone.",
      "Ramp volume: first send to your most engaged segment, then widen over days.",
      "Inventory transactional templates and automations. Neither exports from one provider into another.",
      "Keep the old account read-only for a month, and import its final unsubscribe list before you cancel.",
    ],
    sections: [
      {
        heading: "Why January, and when to start",
        blocks: [
          {
            kind: "p",
            text: "Many teams buy tools on annual plans and review spend at the turn of the year. If your email tool renews in January, the decision has a deadline. Check the renewal date and the notice period in your contract: some annual plans renew automatically unless you cancel ahead of time.",
          },
          {
            kind: "p",
            text: "Then work backwards. A switch that keeps your reputation intact has overlap built in: setup and import, a ramped first send, and a month where the old account stays open. If the renewal is on 15 January, starting in the second week of December is comfortable. Starting on 14 January is not.",
          },
          {
            kind: "p",
            text: "If cost is the reason, do the arithmetic before the work. Which pricing model is cheaper depends on your list size and how often you send. The [pricing calculators](/pricing-calculators) price Mailchimp, Kit, MailerLite, beehiiv and Resend from their own dated pricing pages against paying per send.",
          },
        ],
      },
      {
        heading: "1. Export everything while you still have access",
        blocks: [
          {
            kind: "list",
            items: [
              "**Contacts with their status.** Subscribed, unsubscribed, bounced, complained, unconfirmed. The whole list, not only the active segment.",
              "**Consent records.** Signup source, timestamp, the form or wording used, and the double opt-in confirmation time where you have it. This is your evidence of consent, and it belongs to you, not to the tool.",
              "**Custom fields and tags** that your segments and merge tags depend on.",
              "**The suppression list.** Hard bounces, spam complaints, manual blocks. Often a separate export, and often forgotten.",
              "**Engagement you segment on.** Opens and clicks do not transfer to any other tool. If you send to \"opened in the last 90 days\", compute that now and export it as a field.",
              "**Anything you want from the archive.** Past campaigns and their stats stay with the old provider.",
              "**Templates and flows,** as HTML exports or screenshots, with copy, timings and conditions written down.",
            ],
          },
        ],
      },
      {
        heading: "2. Carry consent over, not only addresses",
        blocks: [
          {
            kind: "p",
            text: "Changing provider does not change who the controller is. Under the GDPR you are, and Article 7(1) requires you to be able to show that each person consented. A move that brings the addresses but leaves the signup dates and confirmation records in a cancelled account loses that evidence.",
          },
          {
            kind: "p",
            text: "So import the records with the contacts. Most tools accept extra columns as custom fields, such as `consent_source`, `consent_at` and `confirmed_at`. If your list was built with [double opt-in](/blog/gdpr-double-opt-in), keep the confirmation timestamp. If you are unsure the list meets the opt-in standard at all, [opt-in vs opt-out](/blog/gdpr-opt-in-vs-opt-out) covers the rules, and a migration is a good moment to drop the rows you cannot justify.",
          },
          {
            kind: "p",
            text: "You do not need to re-confirm a list because it moved tools. Consent is given to you, not to your provider. Do update your privacy notice and processor list if they name the old tool. A list that has not been mailed in a year or more is a different case, covered below.",
          },
        ],
      },
      {
        heading: "3. Suppressions first, then contacts",
        blocks: [
          {
            kind: "p",
            text: "Order matters here more than anywhere. If contacts go in before the suppression list, there is a window where the new tool thinks complainers and dead addresses are mailable. A send in that window is the one migration mistake you cannot undo. [How to migrate a list without wrecking deliverability](/blog/migrate-email-list-without-losing-deliverability) explains why in detail.",
          },
          {
            kind: "steps",
            items: [
              "Import bounces and complaints into the new tool's suppression list.",
              "Import contacts with status preserved: unsubscribed people arrive as unsubscribed, with their original opt-out date if the tool accepts one.",
              "Check that rows the old tool marked bounced or unconfirmed did not arrive as subscribed.",
              "Compare counts: the source total minus the reported skips should equal what landed.",
            ],
          },
          {
            kind: "p",
            text: "Watch for importers that read a status column loosely. An unrecognised status guessed into \"subscribed\" re-subscribes people who left. Test with a 20-row file before the full import.",
          },
        ],
      },
      {
        heading: "4. DNS: add, don't replace",
        blocks: [
          {
            kind: "p",
            text: "Keep your sending domain or subdomain. Mailbox providers score reputation largely per domain, so reusing it carries your history over. Changing domain and provider at the same time restarts that history from zero.",
          },
          {
            kind: "p",
            text: "On the DNS side, add instead of swapping. Publish the new provider's DKIM key under its own selector and add its SPF include next to the old one. Two providers can authenticate one domain at the same time, because DKIM selectors are independent. Leave DMARC as it is. Remove the old provider's records only once the old account has stopped sending. [SPF, DKIM and DMARC explained](/blog/spf-dkim-dmarc-explained) covers alignment, and the ten-lookup limit on SPF that one extra include can push you over.",
          },
        ],
      },
      {
        heading: "5. Ramp the volume",
        blocks: [
          {
            kind: "p",
            text: "Even on the same domain, the new tool sends from different IP addresses, and mailbox providers notice the new path. Do not open with the whole list.",
          },
          {
            kind: "list",
            items: [
              "First send: your most engaged segment, the people who opened or clicked recently.",
              "Read bounce and complaint rates on that send before widening. Bounces should be a fraction of a percent, complaints close to zero.",
              "Grow volume over days, and keep a steady cadence instead of one big catch-up send.",
              "If part of the list has not been mailed in a year, treat it as a re-permission exercise, not a warm-up.",
            ],
          },
          {
            kind: "p",
            text: "Some providers cap new accounts for their first days. If yours does, open the account in December even if the first real send is in January, so the cap has lifted by the time you need full volume.",
          },
        ],
      },
      {
        heading: "6. Transactional email: list every message your app sends",
        blocks: [
          {
            kind: "p",
            text: "If the old tool also sends your app's mail, this is the part that breaks quietly. Make an inventory first: password resets, magic links, receipts, invitations, trial reminders, and anything a background job sends that nobody remembers.",
          },
          {
            kind: "list",
            items: [
              "Rebuild each template in the new tool and send a test of each to a real inbox.",
              "Switch them one at a time, ideally behind a config flag, so you can roll one back without touching the rest.",
              "Use an idempotency key on the send call if the API supports one, so a client retry cannot send a password reset twice.",
              "Check that bounces and complaints on transactional mail feed the same suppression list as your campaigns.",
              "Search your codebase and environment variables for the old provider's API key. The last reference is usually a cron job.",
            ],
          },
        ],
      },
      {
        heading: "7. Rebuild automations, and decide who finishes where",
        blocks: [
          {
            kind: "p",
            text: "No provider exports a flow in a form another tool can import, so automations are rebuilt by hand. Write each one down first: the trigger, every delay, every condition, and every email's copy.",
          },
          {
            kind: "p",
            text: "Then decide what happens to people already inside a flow. The clean rule: anyone mid-sequence finishes on the old tool, and anyone who enters after the cutover date enters on the new one. At cutover, turn off the old flow's entry trigger, not the whole flow, and switch your signup forms the same day so new subscribers land in the new tool.",
          },
        ],
      },
      {
        heading: "8. Tracking links in emails you already sent",
        blocks: [
          {
            kind: "p",
            text: "Every email the old tool sent contains its links: click-tracking redirects through the old provider's domain, or through a custom tracking domain you pointed at it with a CNAME. Those redirects work only while the old provider keeps serving them. If you set up a custom tracking domain, leave its DNS record in place for the month the old account stays open, so links in recent emails keep working.",
          },
          {
            kind: "p",
            text: "In the new tool, check that link tracking is on (or deliberately off), that UTM parameters survive the redirect, and that the unsubscribe link is not wrapped in a tracker.",
          },
        ],
      },
      {
        heading: "9. Time the cutover",
        blocks: [
          {
            kind: "table",
            caption: "A four-week switch, working back from cutover",
            head: ["When", "What"],
            rows: [
              [
                "4 weeks before",
                "Check the renewal date and notice period. Price the new tool on your real volume. Export everything.",
              ],
              [
                "3 weeks before",
                "Set up the sending domain on the new tool. Import suppressions, then contacts. Verify counts.",
              ],
              [
                "2 weeks before",
                "Rebuild templates, segments and automations. Send tests to inboxes at Gmail, Outlook and a company domain.",
              ],
              [
                "1 week before",
                "Move transactional templates one at a time. First real campaign to the engaged segment.",
              ],
              [
                "Cutover",
                "Switch signup forms, close entry to old automations, send to the wider list.",
              ],
              [
                "Cutover + 30 days",
                "Export unsubscribes, bounces and complaints from the old account one last time and import them. Then cancel.",
              ],
            ],
          },
          {
            kind: "p",
            text: "Keep the cutover out of the week of a launch or a big seasonal send. If something goes wrong, you want the spare attention.",
          },
        ],
      },
      {
        heading: "10. Keep the old account read-only for a month",
        blocks: [
          {
            kind: "p",
            text: "The old account keeps receiving events after you stop sending from it. Bounces arrive late, people mark old emails as spam, and, most important, people click the unsubscribe link in an email the old tool sent. That link unsubscribes them in the old tool, not the new one.",
          },
          {
            kind: "p",
            text: "So keep it open for about a month, with sending off and nothing scheduled. At the end, export its unsubscribes, bounces and complaints once more and import them into the new tool. Then cancel. Downgrading to the cheapest tier for that month is usually enough.",
          },
          {
            kind: "note",
            title: "The one people miss",
            text: "Someone who unsubscribed through an old email in week three and then receives a campaign from the new tool has a fair complaint, and will often file it with the spam button. The final re-export is what prevents it.",
          },
        ],
      },
      {
        heading: "How day3 handles it",
        blocks: [
          {
            kind: "p",
            text: "On day3, bounces and complaints are pasted into the Suppressions tab, or posted to the API, before any contacts, and suppressed addresses are filtered out of every later import. CSV import reads a `status` column: unsubscribed rows arrive as unsubscribed with an optional `unsubscribed_at`, rows marked bounced, complained or unconfirmed are skipped, and an unrecognised status is skipped and counted, never guessed into subscribed. Extra columns become custom fields, so consent records come along. From beehiiv, Kit, Mailchimp and MailerLite there is a one-click import with an API key, which maps each provider's statuses the same way and keeps the original signup date.",
          },
          {
            kind: "p",
            text: "Adding a domain never overwrites existing DNS records, so the old provider can stay live through the cutover. New accounts ramp: 250 emails on the first day, then 2,000, 10,000 and 50,000 a day, lifting after 14 days and always within the plan. Automations are rebuilt on a canvas, and transactional mail goes through one `POST /v1/emails` that takes an `Idempotency-Key`. The free tier sends real mail to your own team, 100 emails a month, so the whole switch can be rehearsed before you pay. [Moving to day3](/migrate) walks through it screen by screen.",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "How long does it take to switch email marketing tools?",
        a: "Plan for two to four weeks of work plus a month of overlap. Setup and import take days. The time goes into rebuilding templates and automations, ramping volume, and keeping the old account open long enough to catch late unsubscribes.",
      },
      {
        q: "Do I need to re-confirm my subscribers when I change provider?",
        a: "No. Consent is given to you as the sender, not to the tool you send with. Bring the consent records across with the contacts, and update your privacy notice if it names the old provider. Lists that have not been mailed in a year or more are a separate question.",
      },
      {
        q: "Will switching providers hurt my deliverability?",
        a: "Not much if you keep the same sending domain, import suppressions first and ramp your first sends from your most engaged subscribers. Changing domain at the same time, or mailing the whole list on day one, is what hurts.",
      },
      {
        q: "Can I keep my sending domain when I switch?",
        a: "Yes, and you should. Add the new provider's DKIM record under its own selector and its SPF include next to the old one. Both can authenticate the domain at the same time. Remove the old records only after the old account has stopped sending.",
      },
      {
        q: "What happens to unsubscribe links in emails the old tool sent?",
        a: "They still point at the old tool. Someone who unsubscribes from an old email is unsubscribed there, not in your new tool. Keep the old account open for about a month and import its final unsubscribe list before you cancel.",
      },
      {
        q: "Do automations and templates transfer between email tools?",
        a: "Generally not. Flows have to be rebuilt by hand, and HTML templates usually need rebuilding to stay editable in the new tool's builder. Write down each flow's trigger, delays, conditions and copy before you lose access.",
      },
    ],
    related: [
      "page:/migrate",
      "page:/pricing-calculators",
      "blog:migrate-email-list-without-losing-deliverability",
      "blog:spf-dkim-dmarc-explained",
      "blog:gdpr-double-opt-in",
      "blog:gdpr-opt-in-vs-opt-out",
      "feature:audiences",
    ],
  },
];

export function getBlogPost(slug: string): BlogPost | undefined {
  return blogPosts.find((post) => post.slug === slug);
}

/** Newest first, for the index and the sitemap. */
export function sortedBlogPosts(): BlogPost[] {
  return [...blogPosts].sort((a, b) => b.published.localeCompare(a.published));
}
