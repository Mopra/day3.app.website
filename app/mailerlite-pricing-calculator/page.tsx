import type { Metadata } from "next";

import { ProviderPricingPage } from "@/components/marketing/provider-pricing-page";
import { buildMetadata } from "@/lib/seo";
import { pricingTiers } from "@/lib/site";
import { formatCount, formatUsd } from "@/lib/resend-comparison";
import {
  day3PriceText,
  getCalculatorPage,
  perSendFaq,
} from "@/lib/calculator-pages";
import {
  MAILERLITE_API_IMPORT_LIVE,
  MAILERLITE_FREE_LIMIT,
  MAILERLITE_FREE_SENDS,
  MAILERLITE_MAX_PUBLISHED,
  MAILERLITE_PRICING_URL,
  MAILERLITE_VERIFIED_ON,
  mailerliteModel,
  mailerliteTiers,
  mailerliteWorkedScenarios,
} from "@/lib/mailerlite-comparison";

const calc = getCalculatorPage("mailerlite");
const PATH = calc.path;
const V = MAILERLITE_VERIFIED_ON;
const entry = pricingTiers[0].price;

export const metadata: Metadata = buildMetadata({
  title: calc.metaTitle,
  description: calc.metaDescription,
  path: PATH,
  ogEyebrow: "MailerLite pricing calculator",
  ogTitle: "What your list costs on MailerLite, in US dollars",
  keywords: calc.keywords,
});

// Read live off the snapshot, so the copy can never disagree with the table.
const tier = (max: number) => mailerliteTiers.find((t) => t.max === max)!;
const yearly = (n: number) => Math.round(n * 0.9 * 100) / 100;
const comfort10k = tier(10_000).comfort;
const power10k = tier(10_000).power;
const comfort100k = tier(100_000).comfort;
const comfort25kYearly = mailerliteModel.cost(25_000, 100_000, "yearly").priceUsd ?? 0;
const comfort100kYearly = mailerliteModel.cost(100_000, 200_000, "yearly").priceUsd ?? 0;

const faqs = [
  {
    q: "How much does MailerLite cost in US dollars?",
    a: `On ${V}, MailerLite's own pricing page, read in US dollars, listed Free for up to ${formatCount(MAILERLITE_FREE_LIMIT)} subscribers and ${formatCount(MAILERLITE_FREE_SENDS)} emails a month, then Comfort from ${formatUsd(tier(500).comfort)}/mo and Power from ${formatUsd(tier(500).power)}/mo on monthly billing, both rising with your list. 100,000 subscribers was ${formatUsd(comfort100k)}/mo on Comfort. Yearly billing takes 10% off. Above ${formatCount(MAILERLITE_MAX_PUBLISHED)} subscribers it's Enterprise, priced by sales.`,
  },
  {
    q: "How much does MailerLite cost for 10,000 subscribers?",
    a: `On ${V}, ${formatUsd(comfort10k)}/mo on Comfort billed monthly, or ${formatUsd(yearly(comfort10k))}/mo billed yearly, with up to 100,000 emails a month. Power, with no send cap, was ${formatUsd(power10k)}/mo monthly. Mailed weekly, the same list is 40,000 emails, ${day3PriceText(40_000)}/mo billed per send.`,
  },
  perSendFaq(calc),
  {
    q: "What is a cheaper alternative to MailerLite for a large list?",
    a: `A tool that bills by sends rather than subscribers. 100,000 subscribers mailed twice a month is ${formatUsd(comfort100kYearly)}/mo on MailerLite Comfort billed yearly (checked ${V}). The same 200,000 emails are ${day3PriceText(200_000)}/mo billed per send on day3, with subscribers unlimited. You give up MailerLite's websites, landing pages and designer.`,
  },
  {
    q: "Is day3 cheaper than MailerLite?",
    a: `For most lists mailed weekly or less, yes, by several times. A 25,000-subscriber list mailed weekly is ${formatUsd(comfort25kYearly)}/mo on MailerLite Comfort with yearly billing (checked ${V}); the same 100,000 emails are ${day3PriceText(100_000)}/mo on day3. MailerLite is cheaper under ${formatCount(MAILERLITE_FREE_LIMIT)} subscribers, where its Free plan costs nothing, and for a bigger list mailed close to daily on Power, which has no send cap.`,
  },
  {
    q: "Does MailerLite limit how many emails I send?",
    a: `On Free, to ${formatCount(MAILERLITE_FREE_SENDS)} a month. On Comfort, to 10 times the ceiling of your subscriber tier. Power has no monthly cap, under a fair use policy, and costs more per subscriber. day3 has one meter, emails sent, and subscribers are unlimited on every plan.`,
  },
  {
    q: "What does MailerLite do that day3 doesn't?",
    a: "A drag-and-drop designer, websites and landing pages, pop-ups, quizzes and surveys, digital products and paid newsletters, A/B and multivariate testing, and a mature automation builder. day3 is a narrow tool for product emails, with automations as an early preview.",
  },
  {
    q: "Are these MailerLite's real prices?",
    a: `Yes. Every MailerLite figure was read off MailerLite's own pricing page on ${MAILERLITE_VERIFIED_ON}, in US dollars, at every step of its subscriber slider, on both monthly and yearly billing. The calculator uses the cheapest plan whose send allowance covers your sends, and yearly billing unless you switch it.`,
  },
  {
    q: "Can I move my MailerLite list to day3?",
    a: MAILERLITE_API_IMPORT_LIVE
      ? "Yes. Paste your MailerLite API key into day3's importer and your subscribers and unsubscribes come over. Nobody who unsubscribed on MailerLite is re-subscribed by the move."
      : "Yes. Export your active subscribers from MailerLite as CSV and import them into a day3 audience. Export your unsubscribed, bounced and spam-complaint subscribers too, and add those to day3's suppression list first, so nobody who left is mailed again.",
  },
];

export default function MailerLitePricingCalculatorPage() {
  return (
    <ProviderPricingPage
      provider="mailerlite"
      model={mailerliteModel}
      path={PATH}
      answerNote={`MailerLite is cheaper under ${formatCount(MAILERLITE_FREE_LIMIT)} subscribers, on its Free plan, and for a big list mailed close to daily on Power.`}
      lede="MailerLite bills by how many subscribers you have, and caps how much you send on Comfort. Paying per send bills only the emails that go out, with subscribers unlimited. Move the sliders to price your own list both ways, in US dollars."
      costCaption={`MailerLite billed yearly, in US dollars, which is 10% under monthly; at 10,000 subscribers monthly billing is ${formatUsd(comfort10k)}/mo. Comfort where its send cap covers a weekly send, Power above it.`}
      pricingWorks={[
        {
          title: "Prices in US dollars.",
          body: "MailerLite shows its pricing page in the visitor's local currency. Every figure here was read in US dollars, so a reader in Europe will see different numbers on their own screen.",
        },
        {
          title: "Free, then priced by subscribers.",
          body: `Free holds ${formatCount(MAILERLITE_FREE_LIMIT)} subscribers and ${formatCount(MAILERLITE_FREE_SENDS)} emails a month. Comfort and Power are priced by subscriber tier, from 500 subscribers up to ${formatCount(MAILERLITE_MAX_PUBLISHED)}. Above that is Enterprise, priced through sales. Every subscriber counts, mailed this month or not.`,
        },
        {
          title: "Comfort caps sends, Power doesn't.",
          body: "Comfort allows 10 times the ceiling of your subscriber tier in emails a month. Power has no monthly cap, under a fair use policy, and costs more at every tier.",
        },
        {
          title: "Yearly billing is 10% off.",
          body: `At 10,000 subscribers, Comfort was ${formatUsd(comfort10k)}/mo billed monthly and ${formatUsd(yearly(comfort10k))}/mo billed yearly.`,
        },
      ]}
      meters={[
        {
          title: "MailerLite bills the list",
          body: "Every subscriber counts toward your tier, mailed this month or not. Comfort adds a send cap of 10x the tier; Power lifts it for a higher price.",
        },
        {
          title: "day3 bills the sends",
          body: "Subscribers are free and unlimited. Only the emails you send move the price, so a big list mailed weekly stays cheap.",
        },
        {
          title: "Where that flips",
          body: "A tiny list fits MailerLite Free, and a big list mailed daily can come out cheaper on Power. The calculator shows where the line falls.",
        },
      ]}
      worked={mailerliteWorkedScenarios}
      workedBasis="on MailerLite's yearly prices"
      wins={[
        {
          title: "When the list is tiny.",
          body: `MailerLite Free holds ${formatCount(MAILERLITE_FREE_LIMIT)} subscribers and ${formatCount(MAILERLITE_FREE_SENDS)} emails a month for nothing. day3's free tier only sends to your own team, so the first real email costs ${entry}. If you fit inside MailerLite Free, stay there.`,
        },
        {
          title: "When you send every day.",
          body: "Power has no monthly send cap, so past a certain frequency its flat price beats paying per send. A 25,000-subscriber list mailed daily is a few dollars a month cheaper on MailerLite Power, billed yearly, than on day3.",
        },
        {
          title: "When you want the whole suite.",
          body: "Websites, landing pages, pop-ups, a drag-and-drop designer, digital products, paid newsletters, and A/B testing, all in one login. day3 has signup forms and a composer, and nothing else from that list. If a small marketing team uses that breadth, it's worth more than the difference.",
        },
      ]}
      compareSlug="mailerlite-alternative"
      move={{
        importLive: MAILERLITE_API_IMPORT_LIVE,
        csvSteps: [
          {
            title: "Export your subscribers from MailerLite",
            body: "On MailerLite's Subscribers page, export your active subscribers to CSV, with the fields you use as merge tags.",
          },
          {
            title: "Bring the people who left, first",
            body: "Export the unsubscribed, bounced and spam-complaint subscribers too, and paste them into the Suppressions tab under Audiences in day3. Anything on that list is refused on the way in.",
          },
          {
            title: "Import the CSV into a day3 audience",
            body: `Upload the file; columns are matched by name, and extra columns become custom fields. Each file takes up to 5,000 rows, so split a bigger export, or script it against the API, which takes 1,000 contacts a call. The free tier holds 500 subscribers, so a bigger list needs a paid plan first, from ${entry}/mo.`,
          },
          {
            title: "Verify your domain and send a test",
            body: "Add your sending domain's DKIM, SPF and DMARC records, then send yourself a test before the list sees anything.",
          },
        ],
        caveat:
          "Websites, landing pages, pop-up designs and paid-newsletter billing don't come across, because day3 has none of them. Drag-and-drop designs are rebuilt in day3's composer. Automations are rebuilt by hand on day3's canvas, which is an early preview.",
      }}
      howCalculated={[
        <>
          MailerLite&apos;s prices were read off{" "}
          <a
            href={MAILERLITE_PRICING_URL}
            rel="nofollow noopener"
            className="underline underline-offset-2 hover:text-foreground"
          >
            their pricing page
          </a>{" "}
          on {MAILERLITE_VERIFIED_ON}, in US dollars, at every step of its
          subscriber slider. Prices change; check the source before you quote
          this anywhere that matters.
        </>,
        <>
          MailerLite&apos;s side is the cheapest plan that holds the list and
          the sends: Free up to {formatCount(MAILERLITE_FREE_LIMIT)} subscribers
          and {formatCount(MAILERLITE_FREE_SENDS)} emails, Comfort while the
          sends stay within 10x the tier, Power above that. Above{" "}
          {formatCount(MAILERLITE_MAX_PUBLISHED)} subscribers it&apos;s
          Enterprise, which MailerLite prices through sales.
        </>,
        <>
          Yearly billing by default, which is MailerLite&apos;s lower price, 10%
          under monthly. Switch to monthly to see month-to-month.
        </>,
      ]}
      faqs={faqs}
      related={[
        "compare:mailerlite-alternative",
        "page:/pricing-calculators",
        "page:/mailchimp-pricing-calculator",
        "page:/kit-pricing-calculator",
        "page:/pricing/for",
        "page:/pricing",
      ]}
    />
  );
}
