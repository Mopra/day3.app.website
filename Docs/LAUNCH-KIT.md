# Launch kit: paste-ready copy for day3

Status: draft 2026-11-29, for Morten to review. Schedule and reasoning live in `Docs/GROWTH-PLAN.md`.

## Rules for every piece below

- Honest claims only. No invented numbers, quotes, logos or certifications. Where a real number is needed, there is a `[FILL: ...]` placeholder. Fill it from real data or cut the sentence.
- Never paste a competitor's dollar price. Link the calculators. They carry a "checked on" date.
- The code is **source-available**, never "open source".
- Prices come from the ladder in `src/lib/site.ts`. If the ladder changes, update this file.
- Brand is written `day3` (lowercase). The fixed one-liner is `Marketing + transactional email, billed by sends. $1/mo`. Do not reword it on listings.

Links used below:

- Home: https://day3.app
- Pricing: https://day3.app/pricing
- Calculators: https://day3.app/mailchimp-pricing-calculator, https://day3.app/kit-pricing-calculator, https://day3.app/mailerlite-pricing-calculator, https://day3.app/beehiiv-pricing-calculator, https://day3.app/resend-pricing-calculator
- Pricing by list size: https://day3.app/pricing/for
- MCP docs: https://docs.day3.app/mcp
- MCP endpoint: https://go.day3.app/api/mcp
- Source: https://github.com/Mopra/day3.app
- EU and GDPR: https://day3.app/for/eu-companies, https://day3.app/gdpr

---

## 1. Show HN

### Title (pick one, all under 80 characters)

1. `Show HN: day3, marketing and transactional email billed by sends, not contacts`
2. `Show HN: day3, an email tool priced per send with an MCP server for AI editors`
3. `Show HN: Email for small SaaS, unlimited subscribers, from $1 a month`

Recommendation: title 1. It states what it is and the one idea, and HN readers can judge both. Link: https://day3.app

### First comment (post it within a minute of submitting)

> Hi HN, I'm Morten. I built day3, an email tool for small SaaS teams. It sends product updates and newsletters, and also your app's transactional mail (password resets, receipts, magic links), from one verified domain on one monthly allowance.
>
> The pricing model is why it exists. Most newsletter tools charge by how many contacts you store. day3 charges by how many emails you send in a month. Subscribers are unlimited on every plan. Plans run from $1 for 1,000 emails to $220 for 1,000,000. A list of 9,000 users who get one update a month costs the same as 900 users who get ten.
>
> Why the floor is $1 and not a few cents: delivery is AWS SES at $0.10 per 1,000, and that cost is linear, so there are no volume discounts to pass on. At the small end the real cost is card processing. The fixed fee on a $1 charge eats roughly a third of it. That is why the per-1,000 price is higher on the small plans and flattens out near $0.22 at the top.
>
> How it is built: Next.js on Vercel in Frankfurt, Postgres on Supabase in Frankfurt, a separate Node worker draining a BullMQ queue, and SES in Stockholm. Postgres is the source of truth and queue jobs carry IDs only. Recipients are claimed with an atomic `UPDATE ... WHERE id IN (SELECT ... LIMIT n)`, so a retried job cannot send the same email twice. When SES fails in a way where I cannot tell whether the mail went out, the row goes to a terminal state instead of retrying. I would rather surface one failed email than send someone two password resets. The transactional API is one `POST /v1/emails` in a Resend-like shape, and the `Idempotency-Key` is claimed before the send is processed, so a client racing its own retry still gets one email.
>
> The MCP server is the part I find most interesting. It is remote (`https://go.day3.app/api/mcp`), with OAuth or a bearer key, so Claude Code, Cursor or VS Code can read your audiences, draft a campaign, render a preview and send a test. The problem: language models write Markdown well and block-based email builders badly. So the API takes a small Markdown dialect (buttons, columns, images, callouts) that maps onto real blocks in the visual editor. An AI-written draft opens as editable blocks, not a lump of HTML, and a campaign a human edited converts back to Markdown. The safety line is "who receives it". Drafting and test sends to your own addresses are open. Sending to an audience needs a separate send permission that a human grants, and the send tools are marked destructive so the editor asks first.
>
> Every path that reaches a stranger's inbox (app, API, MCP, automations) runs the same content review and the same reputation checks. Accounts pause on high bounce or complaint rates. That is the cost of a shared SES pool and I would rather be strict than have one bad sender hurt everyone.
>
> What it is not, so nobody has to dig:
>
> - Not open source. The code is public on GitHub as source-available: you can read it, not self-host it.
> - No SOC 2 or ISO 27001.
> - Automations (welcome series, onboarding flows) are an early preview.
> - Shared sending infrastructure, no dedicated IPs.
> - It is one person, me, in Denmark.
>
> The free tier sends for real, but only to your own team (100 emails a month), so you can try the whole flow without a card. Mailing real subscribers starts at $1.
>
> I would like criticism on three things: whether per-send pricing makes sense to you or you think in contacts, the MCP permission model, and anything in the send pipeline that looks wrong. There are calculators on the site comparing the main contact-priced tools, each with the date I last checked their pricing page.

### Reply snippets for predictable questions

- **"Why not just use SES directly?"** You should, if you only need transactional and are happy building bounce handling, suppression, unsubscribe, double opt-in and a list UI yourself. day3 is that layer plus the campaign side, at roughly SES cost plus a margin.
- **"Why not open source?"** I want the code readable so people can check how sending and data handling work. I am not ready to support self-hosting or compete with my own hosted version. Source-available is the honest middle. Happy to hear arguments.
- **"How is this different from Resend?"** Transactional has the same shape on purpose. The difference is the list side: segments, topics, hosted signup forms, double opt-in, campaigns, all on one allowance. There is a calculator for the cost side at /resend-pricing-calculator.
- **"What stops spammers?"** Content review on every send path, sandbox-only sending until you pay, domain verification, and automatic pauses on bad bounce or complaint rates. It is not perfect. It has caught real abuse, and I will keep tightening it.
- **"Will you raise prices?"** Say only what is true on the day. Do not promise a price lock unless one exists.

---

## 2. Product Hunt

**Name:** day3

**Tagline (55 characters, the fixed one-liner):**
`Marketing + transactional email, billed by sends. $1/mo`

Backup tagline if PH rejects the `$`: `Email for SaaS, billed by sends. Unlimited subscribers.` (55 characters)

**Topics:** Email Marketing, Developer Tools, SaaS, Artificial Intelligence (in that order)

**Description (under 260 characters):**

> day3 sends your product updates and your app's transactional email from one domain on one allowance. You pay for emails sent, never for list size. EU-hosted on AWS SES, with an API and an MCP server so Claude Code or Cursor can draft campaigns.

**First maker comment:**

> Hi Product Hunt, I'm Morten, and I built day3.
>
> Most email tools price by the size of your list. The list grows, the bill grows, even if you barely email anyone. For a small SaaS that mostly sends a monthly update and password resets, that felt backwards.
>
> So day3 bills by emails sent. Every plan has unlimited subscribers. It starts at $1 a month for 1,000 emails, and $5 covers 10,000.
>
> What's in it:
>
> - Campaigns with a visual composer and an AI writing assistant on every paid plan
> - Transactional email through one API call, with idempotent retries and per-email status
> - Signup forms (hosted page, embed, popup or plain HTML) with double opt-in on by default
> - Segments, topics and one-click unsubscribe
> - Automations for welcome and onboarding flows (early preview)
> - An MCP server, so your AI editor can draft an email that opens in day3 as editable blocks. It cannot mail your list unless you grant a separate send permission.
> - Hosted in the EU: Vercel and Supabase in Frankfurt, SES in Stockholm
>
> The free plan lets you set everything up and send 100 real emails a month to your own team. Paying is only needed to reach everyone else.
>
> Honest limits: automations are early, there's no SOC 2, and it's a one-person company. If one of those is a dealbreaker for you, I'd rather you know now.
>
> I'd love feedback on the pricing model and the onboarding. I'll be here all day.

**Gallery (1270 x 760, 6 images plus an optional 60 second video):**

1. **The idea.** Big type: "Billed by sends, not list size." Under it, three facts from the ladder: $1/mo to reach your list, $5/mo for 10,000 emails, unlimited subscribers. No competitor names.
2. **The composer.** A real product update in the visual editor, sections visible, AI assistant panel open.
3. **MCP, two halves.** Left: Claude Code with a one-line prompt "draft our December changelog email and send me a test". Right: the same draft open in day3 as blocks. Caption: "Written in your editor, finished in day3."
4. **Transactional.** A `POST /v1/emails` snippet next to the Emails page showing delivered statuses. Use a demo workspace, never real customer data.
5. **Signup forms.** A designed form in the editor with live preview, plus the four install options.
6. **EU and trust.** The three sub-processors with their regions, "DPA published", "double opt-in on by default", "one-click unsubscribe". No badges for things day3 does not hold.
7. Optional: the automations canvas with a 3-step welcome flow, labelled "early preview".

Do not show any calculator screenshot with competitor figures in the gallery.

**Video (optional):** screen recording, no music needed. 0 to 10s pricing slider. 10 to 35s Claude Code drafts a campaign over MCP, then it opens in day3. 35 to 50s send a test, open it on a phone. 50 to 60s the one-liner and day3.app.

---

## 3. Directory descriptions

**One-liner (fixed asset, paste exactly):**
`Marketing + transactional email, billed by sends. $1/mo`

**Three sentences:**

> day3 is email for small SaaS teams: product updates, newsletters and transactional mail from one verified domain on one monthly allowance. You pay for emails sent, never for list size, so every plan includes unlimited subscribers, starting at $1 a month. It is hosted in the EU on AWS SES and comes with a public API and an MCP server, so AI editors like Claude Code and Cursor can draft and test campaigns.

**One paragraph:**

> day3 is a deliberately simple email tool for small SaaS teams and indie developers. It sends product updates, changelogs and newsletters, plus your app's transactional email (password resets, receipts, magic links) through one Resend-style API call, all from the same verified domain and the same monthly allowance. Pricing is by emails sent, not by contacts: every plan has unlimited subscribers, and plans run from $1 a month for 1,000 emails to $220 for 1,000,000. It includes a visual composer with an AI writing assistant, hosted and embeddable signup forms with double opt-in on by default, segments, topics, one-click unsubscribe, automatic bounce and complaint suppression, and early-preview automations for onboarding flows. A remote MCP server lets AI editors draft campaigns that open in day3 as editable blocks, while mailing a real audience needs a separately granted send permission. The application, database and delivery all run in the EU (Frankfurt and Stockholm), with a published DPA. The free plan sets everything up and sends 100 real emails a month to your own team.

**MCP registry description (Smithery, Glama, mcp.so, PulseMCP, official registry):**

> Remote MCP server for day3, an EU-hosted email platform billed by sends. Read audiences and senders, draft campaigns in a Markdown dialect that becomes editable blocks in the day3 composer, render previews and send test emails. Sending or scheduling to a real audience needs a separately granted send permission, and those tools are marked destructive. Set up workspaces from scratch: add a domain, create audiences and signup forms. Auth: OAuth, or a bearer API key. Endpoint: https://go.day3.app/api/mcp

Claude Code install line for listings that ask for one:
`claude mcp add --transport http day3 https://go.day3.app/api/mcp`

**Categories to pick where offered:** Email Marketing, Transactional Email, Newsletter, Developer Tools, Email API.
**Alternatives to tag:** Mailchimp, Kit, MailerLite, beehiiv, Resend, Buttondown, EmailOctopus, Substack, Loops, Brevo.

---

## 4. Reddit drafts

Before posting any of these: read the sidebar that day, post from Morten's own account with real comment history, and stay in the thread for the first two hours to answer.

### 4a. r/mcp

Rules to respect: project posts are welcome if they explain something. No pure link drops.

**Title:** What I learned making an MCP server for email that can draft all day but can't spam

**Body:**

> I run a small email product and added a remote MCP server so Claude Code and Cursor can write campaigns. Two design problems turned out to be more interesting than the plumbing, so sharing in case it helps anyone building a server that can take real-world actions.
>
> **1. Models write Markdown well and email builders badly.** Our editor stores an email as a list of blocks (sections, columns, buttons, images). Asking a model to emit that structure gave brittle results. Asking it for HTML gave a frozen lump nobody could edit afterwards. What worked: a small Markdown dialect. Ordinary Markdown plus a few block constructs for buttons, columns, callouts and images, each mapping to exactly one editor block. Anything the dialect can't express goes through a raw HTML escape hatch instead of being dropped. It also converts back, so a human edit can be read as Markdown, revised by the model and written again.
>
> **2. Put the permission line at "who receives it".** Reading, drafting, previewing and test sends are open, because iterating is the whole point and a test only reaches addresses you name. Sending or scheduling to a real audience needs a separate permission that a human grants on the consent screen. Connecting never includes it. Those two tools are also marked destructive so clients prompt before running them. The server calls the same service layer as the app's own buttons, so there is no MCP-only path around a check.
>
> **Smaller things that mattered:**
> - Remote HTTP with OAuth discovery, so setup is one line and no local package.
> - A `setup_status` tool that returns the remaining onboarding steps and the tool for each. Agents follow it far better than prose docs.
> - Errors that say what to do next, not just what failed.
>
> Happy to go deeper on any of it. If anyone has solved the "model edits a human's draft without trampling it" problem better than round-tripping through Markdown, I'd like to hear how.

**First comment if someone asks which product:** "It's day3 (day3.app), I built it. Docs for the server are at docs.day3.app/mcp."

### 4b. r/SaaS

Rules to respect: no ads. Founder stories and lessons are fine. Keep the link out of the post; answer in comments if asked. Check whether the sub currently routes self-promotion to a weekly thread and use that if so.

**Title:** I priced my SaaS at $1/month. Here's the math on why it can't go lower

**Body:**

> I run a small email-sending SaaS. I wanted the entry plan to be as cheap as possible, because the people I build for (indie devs, tiny SaaS teams) mostly send a monthly update and some password resets.
>
> The raw cost of sending is tiny: about $0.10 per 1,000 emails on AWS SES. So I assumed I could sell 1,000 emails for well under a dollar.
>
> I couldn't. The cost that dominates at the low end isn't infrastructure, it's getting paid. Card processing has a fixed per-charge fee plus a percentage, and the billing layer takes its own cut. On a $1 charge that's roughly a third of the revenue gone before a single email is sent. Below $1 a month, a monthly plan loses money on fees alone.
>
> What that did to the price ladder:
>
> - The small plans have a higher price per 1,000 emails than the big ones, but not because of volume discounts. Sending cost is perfectly linear. It's the fixed fee getting spread over more emails.
> - Past about 100,000 emails a month, the per-1,000 price flattens out, because there's nothing left to spread.
> - Annual billing would ease the fee problem at the bottom, at the cost of a less simple pricing page. Curious whether others found annual worth the complexity at this price point.
>
> The other lesson: pricing by usage instead of by seats or contacts makes the price easy to explain and hard to resent, but it makes revenue lumpier. Some months people send less.
>
> If you've built something with a very low entry price, what did the fees look like for you, and did annual plans change it?

### 4c. r/emailmarketing

Rules to respect: no self-promotion. This post carries no link and no product name. It builds Morten's standing in the sub where people ask "which tool should I use".

**Title:** Moving your list to a new email tool? Bring the unsubscribes and bounces, not just the active contacts

**Body:**

> Writing this down because it's the most common list migration mistake I come across.
>
> When you export from your old tool, it's tempting to export only "subscribed" contacts. That throws away the most important data you have: who unsubscribed, who bounced, and who marked you as spam.
>
> Why it matters:
>
> 1. **Unsubscribes.** If someone left on the old tool and you import them as subscribed on the new one, you are now mailing someone who said no. That's a complaint waiting to happen, and in the EU it's also a consent problem.
> 2. **Hard bounces.** Those addresses don't exist. Sending to them on a fresh domain or a fresh IP pool is the quickest way to tank your reputation in the first week.
> 3. **Spam complaints.** Same, but worse. Mailbox providers weigh complaints very heavily.
>
> What to do:
>
> - Export all statuses, not just active. Most tools have a separate export for unsubscribed and cleaned or bounced contacts.
> - Import them into the new tool's suppression list first, before the active contacts.
> - Send the first campaign from the new tool to your most engaged segment, not the whole list. Then widen over a few sends.
> - Keep SPF, DKIM and DMARC set up before the first send. If you're moving domains too, warm the new one gently.
>
> Anything people would add? I'm especially curious how others handle contacts who were "pending" double opt-in on the old tool.

---

## 5. Indie Hackers milestone post

Post in the Indie Hackers feed, linked to the day3 product page. Fill every `[FILL]` with real numbers or delete the line.

**Title:** Launched day3: email billed by sends, not list size. What the first [FILL: weeks/months] taught me

**Body:**

> I'm Morten, a solo founder in Denmark. I also make exit1.dev. day3 is my email tool for small SaaS teams: product updates and transactional email from one domain, priced by emails sent. Every plan has unlimited subscribers, from $1 a month.
>
> **Where it is today**
>
> - [FILL: number of workspaces / paying accounts, or cut this line]
> - [FILL: emails sent last month, or cut]
> - Shipped since the first version: transactional API, MCP server, signup forms, segments and topics, automations (early preview), webhooks, AI composer.
>
> **Three things I'd do the same again**
>
> 1. **One meter.** Emails are the only thing that costs money. Automations, forms, segments, team members: unlimited. It keeps the pricing page to one slider and one number to explain.
> 2. **A free tier that really sends, but only to your own team.** 100 real emails a month to your own members. People can test the whole thing, opens and clicks included, without me risking the shared sending reputation on strangers' lists.
> 3. **Building for AI editors early.** The MCP server lets Claude Code or Cursor draft a campaign that opens in day3 as editable blocks. It's become [FILL: how people actually use it, or cut].
>
> **Two things I'd do differently**
>
> 1. **Launch earlier.** I spent months building and zero time on distribution. Three months of Search Console shows mostly brand clicks. Good content without links doesn't rank.
> 2. **[FILL: a real lesson, e.g. something about abuse prevention or onboarding]**
>
> **What's next:** this month I'm launching properly (Show HN, Product Hunt, directories) and publishing a newsletter pricing index across 15 tools.
>
> Happy to answer anything about pricing at $1, running on SES, or EU hosting. And if you send a product newsletter, I'd like to know: do you think about your email tool's cost in contacts or in sends?

---

## 6. X and LinkedIn posts

Post 1 (launch day, X and Bluesky):

> I built an email tool that bills by emails sent, not by list size.
>
> 1,000 subscribers or 100,000: same price if you send the same amount.
>
> Newsletters and transactional email, one domain, one allowance. EU-hosted. From $1/mo.
>
> day3.app

Post 2 (MCP, X and Bluesky):

> You can now ask Claude Code to write your product update email.
>
> It drafts it over MCP, and the draft opens in day3 as editable blocks, not a wall of HTML.
>
> It can send you a test. It can't mail your list unless you grant a separate send permission.
>
> docs.day3.app/mcp

Post 3 (build in public, X):

> Why day3's cheapest plan is $1 and not $0.10:
>
> Sending 1,000 emails on SES costs about $0.10.
> Charging a card $1 costs about a third of it in fees.
>
> At the low end you're not paying for email. You're paying for the payment.

Post 4 (LinkedIn, founder voice):

> Most email tools charge for the size of your list, not for what you send.
>
> A list of 10,000 people who hear from you once a month is not 10 times more work to deliver than a list of 1,000. But on most tools it's priced that way.
>
> So I built day3 the other way round. You pay for emails sent. Subscribers are unlimited on every plan. Marketing and transactional email share one domain and one allowance. It's hosted in the EU, from Frankfurt and Stockholm.
>
> It's a small, honest tool, not a marketing suite. If that's what you need, it starts at $1 a month.
>
> Link in the first comment.

Post 5 (LinkedIn, EU angle):

> A question I get from European SaaS founders: "Where does my subscriber list actually live?"
>
> For day3 the answer is short. App hosting in Frankfurt (Vercel). Database in Frankfurt (Supabase). Sending in Stockholm (AWS SES). No third-country transfer, and the DPA is published.
>
> What day3 doesn't have: its own SOC 2 or ISO 27001. If your procurement requires that, it's the wrong tool, and I'd rather say so up front.
>
> Details on our GDPR page, link in the first comment.

---

## 7. Outreach emails

Send from Morten's own address, one at a time, personalised. No sequences that auto-follow-up more than once.

### 7a. To owners of "alternatives to X" lists

**Subject:** A per-send option for your [Mailchimp] alternatives list

> Hi [Name],
>
> I read your post "[exact title]". [One specific sentence about something in it you agreed with or found useful.]
>
> I'm Morten, and I make day3 (day3.app). It might fit the list as a different pricing model from the others: it bills by emails sent instead of contacts, so every plan has unlimited subscribers. It does newsletters and transactional email from one domain, is hosted in the EU, and starts at $1 a month.
>
> Where it's the wrong pick, so you can judge fairly: it has no SOC 2, its automations are an early preview, and it's not built for big marketing teams.
>
> If it's useful, there's a calculator that compares [Mailchimp]'s published pricing at any list size, with the date it was checked: [calculator URL]. Readers of a list like yours tend to want exactly that number.
>
> No pressure either way. Thanks for writing the post.
>
> Morten
> day3.app

### 7b. To bloggers who wrote about Mailchimp or Kit price changes

**Subject:** A calculator for the [Mailchimp] pricing post

> Hi [Name],
>
> Your post on [Mailchimp]'s pricing ("[exact title]") is one of the clearer ones I've read. [One specific sentence, e.g. the point they made about paying for unsubscribed or inactive contacts.]
>
> I built a free calculator that shows what a given list size and sending frequency costs on [Mailchimp]'s published plans, next to a per-send model. It shows the date the prices were last checked, so it stays honest as plans change: [calculator URL]
>
> If your readers would find it useful, feel free to link it or mention it. Full disclosure: the per-send side is my product, day3. The calculator works either way.
>
> Morten
> day3.app

### 7c. Pitch for the newsletter pricing index (journalists and newsletter-industry writers)

**Subject:** Data: what a 10,000 subscriber newsletter costs on 15 tools

> Hi [Name],
>
> I put together a pricing index across 15 newsletter and email tools at five list sizes, using each tool's published pricing page, every figure dated and linked to its source: [index URL]
>
> A few patterns that stood out: [FILL: 2 to 3 findings stated as patterns, no competitor dollar figures in the email].
>
> The full table is downloadable as CSV if it's useful for a piece. I'm the founder of day3, one of the 15 tools, so I've kept the method on the page for anyone to check.
>
> Morten
> day3.app

---

## 8. Short answers for comments and replies

Reuse these in Reddit, HN, X and LinkedIn replies. Each ends with a link only if someone asked for a tool.

- **"Cheapest newsletter tool for a big list?"** "If you send rarely to a big list, look at tools that bill per email sent rather than per contact. The difference grows with list size. I built one (day3), but the per-send model is the point, not my tool. Here's a calculator for your exact list size: [calculator URL]"
- **"Is there an EU-hosted Mailchimp alternative?"** "A few. Check where the database and the sending live, not just the company address, and look for a published DPA. day3 (mine) runs app and database in Frankfurt and sends from Stockholm: day3.app/for/eu-companies"
- **"Can an AI agent send my newsletter?"** "It can, but I'd keep drafting and sending on separate permissions so an agent can iterate freely without mailing your list by accident. That's how day3's MCP server does it: docs.day3.app/mcp"
