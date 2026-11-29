import { audiencePages } from "@/lib/audience-content";
import { blogPosts } from "@/lib/blog-content";
import { calculatorPages } from "@/lib/calculator-pages";
import { comparePages } from "@/lib/compare-content";
import { featurePages } from "@/lib/features-content";
import { docsLinks, type DocsLinkKey } from "@/lib/site";
import { toolPages } from "@/lib/tools";

/**
 * The internal link mesh.
 *
 * Every templated page used to carry exactly two internal links: back to its own
 * hub and out to /pricing. Fifteen pages shared whatever authority the footer
 * passed and nothing else, which is a poor way to tell a crawler which pages
 * belong to the same topic.
 *
 * The mesh lives here rather than in each content module for one reason: labels
 * and descriptions are *resolved* from the content source, so a link can never
 * describe a page differently from the page itself. A route names its neighbours
 * with short refs ("feature:campaigns"), and the resolver looks the rest up.
 *
 * One ref kind leaves the site: "docs:<key>" points at docs.day3.app. It is in
 * the mesh rather than hand-written into each page because the pages that should
 * send a reader to the reference (the API feature, the developer audiences, the
 * transactional comparisons) are exactly the pages this component already ends.
 */

export type InternalLink = {
  label: string;
  href: string;
  description: string;
};

/** Plain pages that aren't in one of the content arrays. */
const standalonePages: Record<string, InternalLink> = {
  "/how-it-works": {
    label: "How send-based pricing works",
    href: "/how-it-works",
    description:
      "What counts as a send, what happens at the monthly cap, and why list size never moves the bill.",
  },
  "/migrate": {
    label: "Moving to day3, screen by screen",
    href: "/migrate",
    description:
      "Add your domain, copy its DKIM, SPF and DMARC records, import a CSV and send a test, in screenshots of the real app.",
  },
  "/deliverability": {
    label: "Deliverability",
    href: "/deliverability",
    description:
      "Authenticated domains, one-click unsubscribe, and automatic suppression of bounces and complaints.",
  },
  "/pricing": {
    label: "Pricing",
    href: "/pricing",
    description:
      "Nine plans from $1/mo for 1,000 emails to $220/mo for 1,000,000. Unlimited subscribers on all of them.",
  },
  "/pricing/for": {
    label: "Pricing by list size",
    href: "/pricing/for",
    description:
      "What 1,000 to 250,000 subscribers cost to email each month, at monthly, weekly and twice-weekly cadence.",
  },
  "/security": {
    label: "Security",
    href: "/security",
    description:
      "EU-only hosting and data residency, an honest compliance posture, and every sub-processor named.",
  },
  "/legal/dpa": {
    label: "Data processing agreement",
    href: "/legal/dpa",
    description:
      "The processor terms, published rather than gated: what day3 does with your data and on whose instructions.",
  },
  "/legal/acceptable-use": {
    label: "Acceptable use",
    href: "/legal/acceptable-use",
    description:
      "What day3 will not carry, and the consent standard every list sent through it has to meet.",
  },
  "/legal/subprocessors": {
    label: "Sub-processors",
    href: "/legal/subprocessors",
    description:
      "Every third party that touches your data, named, with what it does and which region it runs in.",
  },
  "/gdpr": {
    label: "GDPR",
    href: "/gdpr",
    description:
      "How day3 acts as your processor, the rights it upholds, and the agreements on offer.",
  },
  "/pricing-calculators": {
    label: "Email pricing calculators",
    href: "/pricing-calculators",
    description:
      "Mailchimp, Kit, MailerLite, beehiiv and Resend, each priced from their own dated pricing page against paying per send.",
  },
  // The five calculators, resolved from their registry so the anchor text and
  // description match the pages themselves.
  ...Object.fromEntries(
    calculatorPages.map((calc) => [
      calc.path,
      { label: calc.linkLabel, href: calc.path, description: calc.linkDescription },
    ]),
  ),
  "/tools": {
    label: "Free email tools",
    href: "/tools",
    description:
      "An SPF, DKIM and DMARC checker, a subject line checker and the pricing calculators. Free, no signup.",
  },
  // The free tools, resolved from their registry for the same reason.
  ...Object.fromEntries(
    toolPages.map((tool) => [
      tool.path,
      { label: tool.linkLabel, href: tool.path, description: tool.linkDescription },
    ]),
  ),
  "/compare": {
    label: "All comparisons",
    href: "/compare",
    description:
      "How day3's send-based model stacks up against the tools that price by contact count.",
  },
  "/features": {
    label: "All features",
    href: "/features",
    description: "Everything day3 does, and the things it deliberately doesn't.",
  },
  "/for": {
    label: "Who it's for",
    href: "/for",
    description: "Startups, indie developers, and SaaS teams shipping product updates.",
  },
  "/blog": {
    label: "Guides",
    href: "/blog",
    description:
      "Practical writing on deliverability, authentication, compliance, and email pricing.",
  },
};

/**
 * Descriptions for the docs pages worth linking from marketing copy. Written
 * here rather than read from the docs repo: it is a separate deployment on a
 * separate host, so a shared import would couple two builds together for six
 * sentences.
 */
const docsDescriptions: Partial<Record<DocsLinkKey, string>> = {
  index: "The full API reference: endpoints, objects, error codes and the MCP server.",
  quickstart: "From no account to a delivered email in three steps, with a key you mint on the way.",
  emails:
    "POST /v1/emails: the transactional call, its parameters, and the delivery states it moves through.",
  contacts:
    "Create, update and address contacts by email or id, in batches of up to 1,000.",
  webhooks:
    "Delivery, bounce and complaint events pushed to your endpoint, with signature verification.",
  mcp: "Point Claude Code, Cursor or VS Code at one URL and draft campaigns from the editor.",
  migrate:
    "The order of operations for moving a list off another provider: suppressions first, then contacts.",
};

/**
 * Turns a ref into a link. Refs are `feature:<slug>`, `compare:<slug>`,
 * `for:<slug>`, `page:<path>`, `docs:<key>`, or `blog:<slug>`.
 * An unknown ref returns null and is filtered out rather than throwing, so a
 * renamed slug degrades to a missing link instead of a failed build.
 */
function resolve(ref: string): InternalLink | null {
  const [kind, rest] = ref.split(":", 2);
  if (!rest) return null;

  if (kind === "page") return standalonePages[rest] ?? null;

  if (kind === "docs") {
    const entry = docsLinks[rest as DocsLinkKey];
    const description = docsDescriptions[rest as DocsLinkKey];
    if (!entry || !description) return null;
    return { label: entry.label, href: entry.href, description };
  }

  if (kind === "feature") {
    const page = featurePages.find((p) => p.slug === rest);
    if (!page) return null;
    return {
      label: page.navLabel,
      href: page.href ?? `/features/${page.slug}`,
      description: page.summary,
    };
  }

  if (kind === "compare") {
    const page = comparePages.find((p) => p.slug === rest);
    if (!page) return null;
    return {
      label: `day3 vs ${page.competitor}`,
      href: `/compare/${page.slug}`,
      description: page.intro,
    };
  }

  if (kind === "for") {
    const page = audiencePages.find((p) => p.slug === rest);
    if (!page) return null;
    return {
      label: page.navLabel,
      href: `/for/${page.slug}`,
      description: page.summary,
    };
  }

  if (kind === "blog") {
    const post = blogPosts.find((p) => p.slug === rest);
    if (!post) return null;
    return {
      label: post.title,
      href: `/blog/${post.slug}`,
      description: post.summary,
    };
  }

  return null;
}

const PER_SEND_POST = "blog:per-subscriber-vs-per-send-email-pricing";
const CONSENT_POSTS = [
  "blog:gdpr-opt-in-vs-opt-out",
  "blog:soft-opt-in-gdpr-pecr",
  "blog:email-opt-in-laws-by-country",
];

/**
 * Links a page gains from the mesh on top of the refs its own content module
 * lists, keyed by the page's path. This is how a new page joins pages whose
 * content files are owned elsewhere (compare-content.ts, the audience and
 * feature modules) without editing them: the template passes its path to
 * RelatedLinks and the additions are appended, deduplicated as usual.
 *
 * Unknown refs drop out silently, so a post that is renamed degrades to a
 * missing link rather than a failed build.
 */
const DMARC_CHECKER = "page:/tools/dmarc-checker";
const SUBJECT_CHECKER = "page:/tools/subject-line-checker";

const meshAdditions: Record<string, readonly string[]> = {
  "/pricing-calculators": [PER_SEND_POST, "page:/tools"],
  // The deliverability guides send readers to the checker that tests what
  // they just read about. The blog template passes its path for this.
  "/blog/spf-dkim-dmarc-explained": [DMARC_CHECKER],
  "/blog/why-email-goes-to-spam": [DMARC_CHECKER, SUBJECT_CHECKER],
  "/blog/migrate-email-list-without-losing-deliverability": [DMARC_CHECKER],
  "/blog/transactional-and-marketing-one-domain": [DMARC_CHECKER],
  "/blog/one-click-unsubscribe-rfc-8058": [DMARC_CHECKER],
  "/tools/dmarc-checker": ["page:/tools"],
  "/tools/subject-line-checker": ["page:/tools"],
  ...Object.fromEntries(calculatorPages.map((calc) => [calc.path, [PER_SEND_POST]])),
  "/pricing": ["page:/pricing-calculators"],
  "/pricing/for": [PER_SEND_POST, "page:/pricing-calculators"],
  "/compare/mailchimp-alternative": [PER_SEND_POST, "page:/pricing-calculators"],
  "/compare/kit-alternative": [PER_SEND_POST, "page:/pricing-calculators"],
  "/compare/mailerlite-alternative": [PER_SEND_POST, "page:/pricing-calculators"],
  "/compare/beehiiv-alternative": [PER_SEND_POST, "page:/pricing-calculators"],
  "/compare/resend-alternative": ["page:/pricing-calculators"],
  "/gdpr": CONSENT_POSTS,
  "/for/eu-companies": CONSENT_POSTS,
  "/features/signup-forms": [
    "blog:gdpr-double-opt-in",
    "blog:email-sms-consent-separate-checkboxes",
  ],
};

/** Every /pricing/for/<n>-subscribers page shares the hub's additions. */
function additionsFor(path: string): readonly string[] {
  if (/^\/pricing\/for\/\d+-subscribers$/.test(path))
    return [PER_SEND_POST, "page:/pricing-calculators"];
  return meshAdditions[path] ?? [];
}

/** A page's own refs plus whatever the mesh adds for its path. */
export function refsFor(path: string, refs: readonly string[]): string[] {
  return [...refs, ...additionsFor(path)];
}

export function resolveLinks(refs: readonly string[], path?: string): InternalLink[] {
  const seen = new Set<string>();
  const out: InternalLink[] = [];
  for (const ref of path ? refsFor(path, refs) : refs) {
    const link = resolve(ref);
    if (!link || seen.has(link.href)) continue;
    seen.add(link.href);
    out.push(link);
  }
  return out;
}
