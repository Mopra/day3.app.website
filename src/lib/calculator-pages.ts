import {
  day3Cost,
  formatCount,
  formatUsd,
  resendMarketingCost,
  resendMarketingPlans,
  RESEND_PRICING_URL,
  RESEND_VERIFIED_ON,
} from "@/lib/resend-comparison";
import {
  beehiivCost,
  BEEHIIV_PRICING_URL,
  BEEHIIV_VERIFIED_ON,
} from "@/lib/beehiiv-comparison";
import { kitModel } from "@/lib/kit-comparison";
import { mailchimpModel } from "@/lib/mailchimp-comparison";
import { mailerliteModel } from "@/lib/mailerlite-comparison";
import type { ProviderModel } from "@/lib/provider-comparison";

/**
 * The five pricing calculators, as one registry.
 *
 * Each calculator page keeps its own copy, but everything other pages need to
 * say about a calculator lives here: its path, its link label, its sitemap date,
 * and the one quotable answer sentence that leads the page. The link mesh, the
 * sitemap, llms.txt, /pricing, /pricing/for and the homepage all read from this
 * list, so a calculator can never be described two ways.
 *
 * The answer sentence and the cost table are computed from the same dated
 * snapshots the calculators use, and every competitor figure is printed next to
 * the date it was read. day3's side always comes off the ladder in site.ts.
 *
 * Search Console (Aug to Nov 2026) said the head terms ("mailchimp pricing")
 * are out of reach for this domain, while "<tool> pricing calculator", "<tool>
 * cost" and conversational questions rank. So the titles lead with the
 * calculator and the list size, and the answer leads with the competitor.
 */

/** Bump on any substantive edit to the calculator pages' copy or structure. */
export const CALCULATOR_PAGES_UPDATED = "2026-11-29";

export type CalculatorKey = "mailchimp" | "kit" | "mailerlite" | "beehiiv" | "resend";

/** The competitor's side of one cell: the cheapest published plan that fits. */
export type ToolQuote = {
  priceUsd: number | null;
  /** Plan name only, e.g. "Essentials", "Creator", "Pro marketing". */
  plan: string;
  /** True when the price is a floor because overages sit on top of it. */
  lowerBound?: boolean;
};

export type CalculatorPage = {
  key: CalculatorKey;
  /** Display name, e.g. "Mailchimp". */
  tool: string;
  /** Name for headings that need the old brand too, e.g. "Kit (ConvertKit)". */
  longName: string;
  path: string;
  verifiedOn: string;
  pricingUrl: string;
  /** What the tool calls the people on the list: "contact" or "subscriber". */
  unit: "contact" | "subscriber";
  /** The price basis the answer and table use, e.g. "billed yearly". */
  basis: string;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  /** Anchor text wherever another page links here. */
  linkLabel: string;
  /** Link-mesh description. Models only, never a competitor figure. */
  linkDescription: string;
  keywords: string[];
  /** The list size the answer sentence is about. Always mailed weekly. */
  headlineSubscribers: number;
  /** The competitor's cheapest plan for a list mailed `sendsPerMonth` times. */
  quote: (subscribers: number, sendsPerMonth: number) => ToolQuote;
  /** The quotable answer, with the date the competitor figure was read. */
  answer: string;
  /** The date for the sitemap: the newer of the copy edit and the price check. */
  updated: string;
};

/** "$93.50", "from $93.50", or "custom" when the tool prices through sales. */
export function toolPriceText(q: ToolQuote): string {
  if (q.priceUsd === null) return "custom";
  return `${q.lowerBound ? "from " : ""}${formatUsd(q.priceUsd)}`;
}

export function day3PriceText(emails: number): string {
  const price = day3Cost(emails).priceUsd;
  return price === null ? "custom" : formatUsd(price);
}

function newest(a: string, b: string): string {
  return a > b ? a : b;
}

/** The competitor's side, at the price option its calculator opens on. */
function fromProviderModel(model: ProviderModel): CalculatorPage["quote"] {
  return (subscribers, sendsPerMonth) => {
    const q = model.cost(subscribers, subscribers * sendsPerMonth, model.defaultOption);
    return { priceUsd: q.priceUsd, plan: q.plan, lowerBound: q.lowerBound };
  };
}

type Draft = Omit<CalculatorPage, "answer" | "updated" | "metaDescription"> & {
  /** Builds the meta description from the computed headline numbers. */
  describe: (n: Headline) => string;
};

type Headline = {
  subscribers: string;
  emails: string;
  toolPrice: string;
  plan: string;
  day3Price: string;
};

function headlineFor(d: Pick<Draft, "headlineSubscribers" | "quote">): Headline {
  const emails = d.headlineSubscribers * 4;
  const q = d.quote(d.headlineSubscribers, 4);
  return {
    subscribers: formatCount(d.headlineSubscribers),
    emails: formatCount(emails),
    toolPrice: toolPriceText(q),
    plan: q.plan,
    day3Price: day3PriceText(emails),
  };
}

function build(d: Draft): CalculatorPage {
  const h = headlineFor(d);
  const { describe, ...rest } = d;
  const answer = `A ${h.subscribers}-${d.unit} list mailed weekly costs ${h.toolPrice}/mo on ${d.tool} ${h.plan} (${d.basis}, prices checked ${d.verifiedOn}). The same ${h.emails} emails cost ${h.day3Price}/mo billed per send on day3.`;
  return {
    ...rest,
    answer,
    metaDescription: describe(h),
    updated: newest(CALCULATOR_PAGES_UPDATED, d.verifiedOn),
  };
}

const mailchimp = build({
  key: "mailchimp",
  tool: "Mailchimp",
  longName: "Mailchimp",
  path: "/mailchimp-pricing-calculator",
  verifiedOn: mailchimpModel.verifiedOn,
  pricingUrl: mailchimpModel.pricingUrl,
  unit: "contact",
  basis: "year-one price",
  metaTitle: "Mailchimp pricing calculator for 1k to 100k contacts",
  describe: (h) =>
    `Mailchimp pricing calculator: ${h.subscribers} contacts cost ${h.toolPrice}/mo on ${h.plan} in year one (checked ${mailchimpModel.verifiedOn}). Mailed weekly, pay-per-send is ${h.day3Price}/mo. Costs from 1k to 100k contacts.`,
  h1: "Mailchimp pricing calculator: what 1,000 to 100,000 contacts cost",
  linkLabel: "Mailchimp pricing calculator",
  linkDescription:
    "What 1,000 to 100,000 contacts cost on Mailchimp's published plans and send caps, dated and sourced, against paying per send. Including where Mailchimp wins.",
  keywords: [
    "mailchimp pricing calculator",
    "mailchimp cost calculator",
    "mailchimp cost for 10000 contacts",
    "mailchimp vs pay per send",
    "cheaper alternative to mailchimp for large list",
    "mailchimp preisrechner",
    "calculadora de preços mailchimp",
  ],
  headlineSubscribers: 10_000,
  quote: fromProviderModel(mailchimpModel),
});

const kit = build({
  key: "kit",
  tool: "Kit",
  longName: "Kit (ConvertKit)",
  path: "/kit-pricing-calculator",
  verifiedOn: kitModel.verifiedOn,
  pricingUrl: kitModel.pricingUrl,
  unit: "subscriber",
  basis: "billed yearly",
  metaTitle: "Kit (ConvertKit) pricing calculator by list size",
  describe: (h) =>
    `Kit pricing calculator: ${h.subscribers} subscribers cost ${h.toolPrice}/mo on ${h.plan}, billed yearly (checked ${kitModel.verifiedOn}). Mailed weekly, pay-per-send is ${h.day3Price}/mo. Costs from 1k to 100k.`,
  h1: "Kit (ConvertKit) pricing calculator: what your list costs",
  linkLabel: "Kit (ConvertKit) pricing calculator",
  linkDescription:
    "What 1,000 to 100,000 subscribers cost on Kit's published Free and Creator plans, dated and sourced, against paying per send. Including where Kit wins.",
  keywords: [
    "kit pricing calculator",
    "convertkit pricing calculator",
    "kit cost for 25000 subscribers",
    "convertkit cost per month",
    "kit vs pay per send",
    "cheaper alternative to convertkit for large list",
  ],
  headlineSubscribers: 25_000,
  quote: fromProviderModel(kitModel),
});

const mailerlite = build({
  key: "mailerlite",
  tool: "MailerLite",
  longName: "MailerLite",
  path: "/mailerlite-pricing-calculator",
  verifiedOn: mailerliteModel.verifiedOn,
  pricingUrl: mailerliteModel.pricingUrl,
  unit: "subscriber",
  basis: "billed yearly, in US dollars",
  metaTitle: "MailerLite pricing in USD: cost calculator by list size",
  describe: (h) =>
    `MailerLite cost in US dollars: ${h.subscribers} subscribers are ${h.toolPrice}/mo on ${h.plan}, billed yearly (checked ${mailerliteModel.verifiedOn}). Mailed weekly, pay-per-send is ${h.day3Price}/mo. 1k to 100k.`,
  h1: "MailerLite pricing calculator: what your list costs, in US dollars",
  linkLabel: "MailerLite pricing calculator",
  linkDescription:
    "What 1,000 to 100,000 subscribers cost on MailerLite's published Comfort and Power prices in US dollars, dated and sourced, against paying per send.",
  keywords: [
    "mailerlite pricing calculator",
    "mailerlite pricing usa",
    "mailerlite cost",
    "mailerlite cost for 10000 subscribers",
    "mailerlite vs pay per send",
    "cheaper alternative to mailerlite for large list",
  ],
  headlineSubscribers: 10_000,
  quote: fromProviderModel(mailerliteModel),
});

const beehiiv = build({
  key: "beehiiv",
  tool: "beehiiv",
  longName: "beehiiv",
  path: "/beehiiv-pricing-calculator",
  verifiedOn: BEEHIIV_VERIFIED_ON,
  pricingUrl: BEEHIIV_PRICING_URL,
  unit: "subscriber",
  basis: "billed yearly",
  metaTitle: "beehiiv pricing calculator for 1k to 100k subscribers",
  describe: (h) =>
    `beehiiv pricing calculator: ${h.subscribers} subscribers cost ${h.toolPrice}/mo on ${h.plan}, billed yearly (checked ${BEEHIIV_VERIFIED_ON}). Mailed weekly, pay-per-send is ${h.day3Price}/mo. Costs from 1k to 100k.`,
  h1: "beehiiv pricing calculator: what 1,000 to 100,000 subscribers cost",
  linkLabel: "beehiiv pricing calculator",
  linkDescription:
    "What 1,000 to 100,000 subscribers cost on beehiiv's published Free, Lite and Pro plans, dated and sourced, against paying per send. Including where beehiiv wins.",
  keywords: [
    "beehiiv pricing calculator",
    "beehiiv cost for 10000 subscribers",
    "beehiiv cost per month",
    "beehiiv vs pay per send",
    "cheaper alternative to beehiiv for large list",
  ],
  headlineSubscribers: 10_000,
  quote: (subscribers) => {
    const q = beehiivCost(subscribers, "yearly");
    return { priceUsd: q.priceUsd, plan: q.plan };
  },
});

const resend = build({
  key: "resend",
  tool: "Resend",
  longName: "Resend",
  path: "/resend-pricing-calculator",
  verifiedOn: RESEND_VERIFIED_ON,
  pricingUrl: RESEND_PRICING_URL,
  unit: "contact",
  basis: "marketing plan, broadcasts only",
  metaTitle: "Resend pricing calculator: emails and contacts, in USD",
  describe: (h) =>
    `Resend price calculator: ${h.subscribers} marketing contacts are ${h.toolPrice}/mo on ${h.plan} (checked ${RESEND_VERIFIED_ON}), plus transactional. Mailed weekly, pay-per-send is ${h.day3Price}/mo for both.`,
  h1: "Resend pricing calculator: transactional and marketing, side by side",
  linkLabel: "Resend pricing calculator",
  linkDescription:
    "What Resend's transactional and marketing plans cost together for your volume, dated and sourced, against one per-send bill. Including where Resend wins.",
  keywords: [
    "resend pricing calculator",
    "resend price",
    "resend pricing",
    "resend cost for 100000 emails",
    "resend broadcasts pricing",
    "resend vs pay per send",
  ],
  headlineSubscribers: 10_000,
  quote: (subscribers) => {
    const q = resendMarketingCost(subscribers);
    const plan = resendMarketingPlans.find((p) => p.contacts >= subscribers);
    return { priceUsd: q.priceUsd, plan: plan ? plan.name : "Enterprise" };
  },
});

export const calculatorPages: CalculatorPage[] = [mailchimp, kit, mailerlite, beehiiv, resend];

export function getCalculatorPage(key: CalculatorKey): CalculatorPage {
  return calculatorPages.find((p) => p.key === key)!;
}

/**
 * The embeddable copy of each calculator lives at /embed/<key>: the widget
 * alone, noindex, frameable from any site (see the headers in next.config.ts).
 * The snippet carries a plain followable credit link outside the iframe too,
 * because a link inside an iframe counts for the framed page, not the host.
 */
export function embedPathFor(key: CalculatorKey): string {
  return `/embed/${key}`;
}

/** Height that fits the widget at desktop width; narrower screens scroll inside. */
export const EMBED_HEIGHT = 860;

export function embedSnippet(page: CalculatorPage, origin = "https://day3.app"): string {
  return [
    `<iframe src="${origin}${embedPathFor(page.key)}" title="${page.linkLabel}" width="100%" height="${EMBED_HEIGHT}" style="border:0;max-width:960px" loading="lazy"></iframe>`,
    `<p>Calculator by <a href="${origin}${page.path}">day3</a></p>`,
  ].join("\n");
}

/** Link-mesh refs for every calculator, optionally without one. */
export function calculatorRefs(except?: CalculatorKey): string[] {
  return calculatorPages.filter((p) => p.key !== except).map((p) => `page:${p.path}`);
}

/** The list sizes every calculator's cost table prices. All have a /pricing/for page. */
export const costTableSizes = [1_000, 5_000, 10_000, 25_000, 50_000, 100_000] as const;

export type CostRow = {
  subscribers: number;
  weeklyEmails: number;
  tool: ToolQuote;
  day3Weekly: number | null;
  day3Monthly: number | null;
  /** Who is cheaper at the weekly cadence. A floor can only ever show day3 winning. */
  winner: "day3" | "tool" | "tie" | "unknown";
};

export function costRows(page: CalculatorPage): CostRow[] {
  return costTableSizes.map((subscribers) => {
    const weeklyEmails = subscribers * 4;
    const tool = page.quote(subscribers, 4);
    const day3Weekly = day3Cost(weeklyEmails).priceUsd;
    const day3Monthly = day3Cost(subscribers).priceUsd;

    let winner: CostRow["winner"] = "unknown";
    if (tool.priceUsd !== null && day3Weekly !== null) {
      if (tool.priceUsd === day3Weekly && !tool.lowerBound) winner = "tie";
      else if (day3Weekly < tool.priceUsd) winner = "day3";
      else if (!tool.lowerBound) winner = "tool";
    }

    return { subscribers, weeklyEmails, tool, day3Weekly, day3Monthly, winner };
  });
}

/**
 * The lowest sends a month (up to daily) at which the competitor is cheaper for
 * this list, and the first cadence where no honest answer exists: a price that
 * is only a floor (unpublished overages on top) and sits under day3's, or a side
 * that prices through sales. A floor never counts as the competitor winning.
 */
export function crossoverFor(
  page: CalculatorPage,
  subscribers: number,
): { wins: number | null; unknownFrom: number | null } {
  let unknownFrom: number | null = null;
  for (let sends = 1; sends <= 30; sends += 1) {
    const q = page.quote(subscribers, sends);
    const d = day3Cost(subscribers * sends).priceUsd;
    if (q.priceUsd === null || d === null) {
      unknownFrom ??= sends;
      continue;
    }
    if (q.priceUsd < d) {
      if (!q.lowerBound) return { wins: sends, unknownFrom };
      unknownFrom ??= sends;
    }
  }
  return { wins: null, unknownFrom };
}

/**
 * Each calculator's own crossover question, computed for its headline list
 * rather than asserted. The generic "Is paying per email send better than paying
 * per subscriber?" lives only on the blog post and the /pricing-calculators hub,
 * so five pages don't compete for the same query.
 */
export function perSendFaq(page: CalculatorPage): { q: string; a: string } {
  const n = page.headlineSubscribers;
  const { wins, unknownFrom } = crossoverFor(page, n);
  const list = `${formatCount(n)} ${page.unit}s`;
  const prices = `${page.tool}'s published prices (checked ${page.verifiedOn})`;
  let tail: string;
  if (wins === 1)
    tail = `With ${list}, ${page.tool} is cheaper at any cadence on ${prices}, so stay there.`;
  else if (wins !== null)
    tail = `With ${list} on ${prices}, paying per send is cheaper up to ${wins - 1} sends a month, and ${page.tool} wins from ${wins}.`;
  else if (unknownFrom !== null)
    tail = `With ${list} on ${prices}, paying per send is cheaper up to ${unknownFrom - 1} sends a month. Past that, ${page.tool} adds overages it doesn't publish, so we can't say.`;
  else
    tail = `With ${list} on ${prices}, paying per send stays cheaper at every cadence up to daily.`;
  return {
    q: `How often would I have to mail for ${page.tool} to be cheaper than paying per send?`,
    a: `${page.tool} charges for every ${page.unit} on the list each month, mailed or not. Paying per send charges only for the emails that go out, so the answer turns on how many emails each ${page.unit} gets a month. ${tail}`,
  };
}
