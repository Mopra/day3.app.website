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
  KIT_API_IMPORT_LIVE,
  KIT_FREE_LIMIT,
  KIT_MAX_PUBLISHED,
  KIT_PRICING_URL,
  KIT_VERIFIED_ON,
  kitCreatorTiers,
  kitModel,
  kitWorkedScenarios,
} from "@/lib/kit-comparison";

const calc = getCalculatorPage("kit");
const PATH = calc.path;
const entry = pricingTiers[0].price;

export const metadata: Metadata = buildMetadata({
  title: calc.metaTitle,
  description: calc.metaDescription,
  path: PATH,
  ogEyebrow: "Kit pricing calculator",
  ogTitle: "What your list costs on Kit (ConvertKit)",
  keywords: calc.keywords,
});

// Read live off the snapshot, so the copy can never disagree with the table.
// Under Kit's free limit the model quotes Free and carries Creator as `alt`.
const creator = (n: number, option = "yearly") => {
  const q = kitModel.cost(n, 0, option);
  return q.alt ? q.alt.priceUsd : (q.priceUsd ?? 0);
};
const creator10k = creator(10_000);
const creator10kMonthly = creator(10_000, "monthly");
const creator15k = creator(15_000);
const creator25k = creator(25_000);
const creator100k = creator(100_000);
const creator100kMonthly = creator(100_000, "monthly");

const faqs = [
  {
    q: "How much does Kit cost for 10,000 subscribers?",
    a: `Nothing on Kit's Free plan, which held up to ${formatCount(KIT_FREE_LIMIT)} subscribers with unlimited broadcasts on ${KIT_VERIFIED_ON}. Sequences and visual automations need Creator, which was ${formatUsd(creator10k)}/mo billed yearly or ${formatUsd(creator10kMonthly)}/mo monthly for 10,000 subscribers. Mailed weekly, the same list is 40,000 emails, ${day3PriceText(40_000)}/mo billed per send.`,
  },
  {
    q: "How much does Kit cost?",
    a: `On ${KIT_VERIFIED_ON}, Kit's own pricing page listed Free for up to ${formatCount(KIT_FREE_LIMIT)} subscribers, then Creator priced by list size: ${formatUsd(creator(15_000, "monthly"))}/mo for 15,000 subscribers on monthly billing, or ${formatUsd(creator15k)}/mo on yearly billing, and ${formatUsd(creator100kMonthly)}/mo monthly for 100,000. Pro costs more. Above ${formatCount(KIT_MAX_PUBLISHED)} subscribers it's a custom plan.`,
  },
  perSendFaq(calc),
  {
    q: "What is a cheaper alternative to Kit (ConvertKit) for a large list?",
    a: `A tool that bills by sends rather than subscribers. 100,000 subscribers on Kit Creator was ${formatUsd(creator100k)}/mo billed yearly on ${KIT_VERIFIED_ON}, however often you mail them. Mailed twice a month, that list is 200,000 emails, ${day3PriceText(200_000)}/mo billed per send on day3. Kit stays the better buy if you mail daily or sell through its creator tools.`,
  },
  {
    q: "Is day3 cheaper than Kit?",
    a: `Once a list outgrows Kit's free plan, usually by several times. A 25,000-subscriber list on Kit Creator is ${formatUsd(creator25k)}/mo on yearly billing (checked ${KIT_VERIFIED_ON}); mailed weekly that's 100,000 emails, which is ${day3PriceText(100_000)}/mo on day3. Kit is cheaper while your list fits its Free plan, and for a large list mailed close to daily, because Kit's sends are unlimited.`,
  },
  {
    q: "What's the best Kit alternative for a software team?",
    a: "If the job is telling users what shipped, day3 is built for exactly that: campaigns, signup forms, transactional email from the same domain, and a bill set by emails sent rather than subscribers. If the job is a creator business with sequences, a storefront and paid recommendations, Kit is the better tool and we would say so.",
  },
  {
    q: "What does Kit do that day3 doesn't?",
    a: "A lot, and the calculator doesn't price it. Kit has a creator storefront for digital products and paid newsletters, a recommendations network, sponsorships, a newsletter website, and mature visual automations and sequences. day3 has automations for welcome, onboarding and win-back flows as an early preview, and none of the commerce.",
  },
  {
    q: "Are these Kit's real prices?",
    a: `Yes. Every Kit figure comes from Kit's own pricing page on ${KIT_VERIFIED_ON}, from the same tier table its subscriber slider reads. Yearly billing is ten months' price for twelve; we divide the yearly total by twelve, which is a few cents lower than the rounded figure Kit displays.`,
  },
  {
    q: "Can I move my Kit list to day3?",
    a: KIT_API_IMPORT_LIVE
      ? "Yes. Paste your Kit API key into day3's importer and your subscribers and unsubscribes come over. Nobody who unsubscribed on Kit is re-subscribed by the move."
      : "Yes. Export your subscribers from Kit as CSV and import them into a day3 audience. Export your unsubscribed (Kit calls them cancelled), bounced and complained subscribers too, and add those to day3's suppression list first, so nobody who left is mailed again.",
  },
];

export default function KitPricingCalculatorPage() {
  return (
    <ProviderPricingPage
      provider="kit"
      model={kitModel}
      path={PATH}
      answerNote={`Kit is cheaper while the list fits its Free plan, up to ${formatCount(KIT_FREE_LIMIT)} subscribers, and for a big list mailed close to daily.`}
      lede="Kit bills by how many subscribers you have, however often you mail them. Paying per send bills only the emails that go out, with the list unlimited. If your Kit bill has been climbing with the list, move the sliders to price it the other way."
      costCaption={`Kit billed yearly: ten months' price for twelve. Under ${formatCount(KIT_FREE_LIMIT)} subscribers this is Kit Free, which leaves out sequences and visual automations; Creator for 10,000 is ${formatUsd(creator10k)}/mo billed yearly.`}
      pricingWorks={[
        {
          title: "Free up to 10,000 subscribers.",
          body: `Kit's Free plan holds up to ${formatCount(KIT_FREE_LIMIT)} subscribers with unlimited broadcasts. Sequences and visual automations start on the paid Creator plan.`,
        },
        {
          title: "Creator is priced by list size.",
          body: `Creator has a price for each of ${kitCreatorTiers.length} subscriber tiers, from ${formatCount(kitCreatorTiers[0].max)} subscribers up to ${formatCount(KIT_MAX_PUBLISHED)}, mostly in steps of about 10,000 subscribers once the list passes 25,000. Above ${formatCount(KIT_MAX_PUBLISHED)}, Kit prices a custom plan through sales. Pro adds features and costs more at every tier.`,
        },
        {
          title: "Every subscriber counts, sends don't.",
          body: "The tier is set by everyone on the list, mailed this month or not. Sends are unlimited on every plan, so mailing more often never moves the bill and mailing less never lowers it.",
        },
        {
          title: "Yearly billing is two months free.",
          body: `Paid yearly, Kit charges ten months' price for twelve. At 100,000 subscribers that was ${formatUsd(creator100k)}/mo billed yearly against ${formatUsd(creator100kMonthly)}/mo monthly.`,
        },
      ]}
      meters={[
        {
          title: "Kit bills the list",
          body: "Every subscriber counts toward your Creator tier, mailed this month or not. The bill steps up each time the list crosses into a bigger tier.",
        },
        {
          title: "day3 bills the sends",
          body: "Subscribers are free and unlimited. Only the emails you send move the price, so a big list mailed weekly stays cheap.",
        },
        {
          title: "Where that flips",
          body: "Kit's sends are unlimited and its Free plan holds 10,000 subscribers. A small list, or a big one mailed daily, can come out cheaper there.",
        },
      ]}
      worked={kitWorkedScenarios}
      workedBasis="on Kit's yearly prices"
      wins={[
        {
          title: "When the list fits Kit Free.",
          body: `Kit's Free plan holds up to ${formatCount(KIT_FREE_LIMIT)} subscribers with unlimited broadcasts. day3's free tier only sends to your own team, so the first real email costs ${entry}. If broadcasts are all you need and you're under ${formatCount(KIT_FREE_LIMIT)}, Kit Free costs less. Sequences and visual automations need Creator, though, and that's where the calculator's second Kit line comes in.`,
        },
        {
          title: "When you send every day.",
          body: "Kit charges nothing per send, so a daily newsletter costs the same as a monthly one. Per-send pricing can't beat a flat fee at that frequency once the list is big. A 25,000-subscriber list mailed daily is cheaper on Kit.",
        },
        {
          title: "When the newsletter is the business.",
          body: "Digital products, paid newsletters, paid recommendations, sponsorships, a creator network, and years of polish on sequences and visual automations. day3 does none of the commerce, and its automations are an early preview. If those earn you money, that's worth more than the difference in the bill.",
        },
      ]}
      compareSlug="kit-alternative"
      move={{
        importLive: KIT_API_IMPORT_LIVE,
        csvSteps: [
          {
            title: "Export your subscribers from Kit",
            body: "On Kit's Subscribers page, select everyone and export to CSV. Email address and first name come with it.",
          },
          {
            title: "Bring the people who left, first",
            body: "Filter Kit's subscribers to cancelled (Kit's word for unsubscribed), bounced and complained, export those, and paste them into the Suppressions tab under Audiences in day3. Anything on that list is refused on the way in.",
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
          "Sequences, visual automations, landing pages, products and paid subscriptions don't come across. day3 has automations of its own as an early preview, so a welcome or onboarding sequence can be rebuilt there by hand. Plan that rebuild before the move if a sequence is doing real work for you.",
      }}
      howCalculated={[
        <>
          Kit&apos;s prices were read off{" "}
          <a
            href={KIT_PRICING_URL}
            rel="nofollow noopener"
            className="underline underline-offset-2 hover:text-foreground"
          >
            their pricing page
          </a>{" "}
          on {KIT_VERIFIED_ON}, from the tier table its subscriber slider uses.
          Prices change; check the source before you quote this anywhere that
          matters.
        </>,
        <>
          Kit&apos;s side is the cheapest plan that holds the list: Free up to{" "}
          {formatCount(KIT_FREE_LIMIT)} subscribers, then Creator up to{" "}
          {formatCount(KIT_MAX_PUBLISHED)}. Above that Kit prices a custom plan
          through sales. Where Free fits, Creator at the same list size is shown
          alongside, because Free leaves out sequences and automations.
        </>,
        <>
          Yearly billing by default, which is Kit&apos;s lower price: ten
          months&apos; price for twelve, divided by twelve. Switch to monthly to
          see month-to-month.
        </>,
      ]}
      faqs={faqs}
      related={[
        "compare:kit-alternative",
        "page:/pricing-calculators",
        "page:/beehiiv-pricing-calculator",
        "page:/mailchimp-pricing-calculator",
        "page:/pricing/for",
        "page:/pricing",
      ]}
    />
  );
}
