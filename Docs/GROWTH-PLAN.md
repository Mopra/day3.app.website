# Growth plan: off-site traffic for day3.app

Status: draft 2026-11-29, for Morten to review. Runs 8 weeks, Mon 2026-11-30 to Sun 2027-01-24.
Companion files: `Docs/SEO-PLAN.md` (on-site), `Docs/LAUNCH-KIT.md` (paste-ready copy).

## The diagnosis in four lines

1. The content is good enough. The domain is not trusted yet. 81 pages indexed, average position 14, almost no backlinks.
2. Google will not move day3 onto page one for "mailchimp alternative" until other sites point at it. That takes months. Referral traffic does not.
3. So for the next 8 weeks, traffic comes from **other people's pages**: launch sites, directories, registries, communities, newsletters. Every one of those also leaves a link, which is what lifts the organic curve later.
4. day3 has two angles nobody else in this price range has: **billed by sends with unlimited subscribers**, and **a remote MCP server that lets an AI agent write and send campaigns safely**. Lead with whichever angle the audience in front of you cares about. Never both at once in one headline.

## Ground rules (carry over from SEO-PLAN)

- Honest claims only. No invented numbers, testimonials, logos or certifications. day3 has no SOC 2 or ISO 27001 and says so.
- Never print a competitor's dollar price in posts, comments or outreach. Link the calculators instead. They carry a visible "checked on" date.
- The directory one-liner is a fixed asset: `Marketing + transactional email, billed by sends. $1/mo` (from `siteConfig.oneLiner`). Do not reword it on listings.
- The app code is public on GitHub but **source-available, not open source**. Say "source-available" every time. Never "open source". HN will check.
- One person, one account, one voice. Communities punish brand accounts and sock puppets. Morten posts as Morten.
- No vote rings, ever. Asking friends to "check it out" is fine. Asking them to upvote gets HN and PH posts killed.

## Owners

- **Founder**: needs Morten's own identity or accounts (HN, Reddit, Product Hunt, Indie Hackers, X, LinkedIn, Bluesky, podcasts, outreach from his address). Cannot be delegated without looking fake.
- **Agent**: drafting, submissions to forms, GitHub PRs, registry metadata, tool building, monitoring, reporting. Some agent tasks still need a founder login once (marked "agent, founder login").

Effort: S = under 1 hour, M = half a day, L = 2 days or more.
Impact: what it does to weekly referral sessions and referring domains, not a promise.

---

## What to drop (and why)

These were considered and cut. Do not spend time on them in the next 8 weeks.

- **"Submit to 200 directories" services and the long tail of launch sites.** Mostly nofollow, near-zero real visitors, and a cluster of spammy links is worth nothing. The list below is the dozen that still send people.
- **OpenAlternative, awesome-selfhosted, awesome-opensource style lists.** They require an OSI open source license. day3 is source-available. Submitting would be rejected and would read as dishonest.
- **Capterra / GetApp / Software Advice paid listings.** Pay-per-click for a $1 to $220 product. The economics do not work.
- **Paid ads.** No conversion data yet to bid against. Revisit after the launch data comes in.
- **There's An AI For That and AI tool directories.** day3 is an email tool with AI in it, not an AI tool. Wrong audience.
- **Generic "how to grow a newsletter" content.** beehiiv and Substack own it (already in SEO-PLAN).
- **Quora and Facebook groups.** Low intent, poor link value, slow.
- **Slant.** Mostly dormant. Do it only if a spare 10 minutes turns up.

---

## Week-by-week plan

Each week adds one new traffic source and keeps the previous ones running.

### Week 1 (Nov 30 to Dec 6): Measurement, MCP registries, core directories

New source: **the MCP ecosystem**. It is small, fast-growing, and day3 is one of very few email products with a remote MCP server that has OAuth and a send-permission split. Registries are read by people, by editors and by AI assistants choosing tools.

| Item | Why it brings traffic | Effort | Impact | Owner |
|---|---|---|---|---|
| Measurement setup (see KPIs section): GA4 channel groups, UTM sheet, Bing Webmaster Tools import from Search Console, Ahrefs Webmaster Tools (free, verified site) for backlink counts | Without it, nothing below can be judged. Bing matters on its own: ChatGPT search and Copilot lean on Bing's index | S | Enables everything | Agent, founder login |
| Keyword alerts: F5Bot (Reddit + HN + Lobsters) for "mailchimp price", "mailchimp expensive", "kit pricing", "convertkit price", "newsletter pricing", "resend alternative", "email mcp", "SES newsletter" | Finds the threads where a helpful answer earns visits for months | S | Medium, compounding | Agent sets up, founder answers |
| Official MCP Registry entry (`registry.modelcontextprotocol.io`) for the remote server at `https://go.day3.app/api/mcp`, published with the `mcp-publisher` CLI using DNS verification for the `app.day3` namespace | Upstream source many other directories and clients now pull from. One entry feeds several | S | Medium | Agent (needs a DNS TXT record on day3.app) |
| Smithery, Glama, mcp.so, PulseMCP, mcpservers.org, cursor.directory (MCP section) | Each is where developers browse for servers. PulseMCP also has a weekly newsletter that covers new servers | M total | Medium | Agent drafts and submits, founder login where a GitHub sign-in is required |
| PR to `punkpeye/awesome-mcp-servers` (Communication or Marketing category, marked remote) and any actively merged "remote MCP servers" list | GitHub links are crawled heavily and read by LLMs. These lists are copied into many other pages | S | Medium, long tail | Agent prepares, opens with founder's GitHub |
| AlternativeTo: list day3, then add it as an alternative to Mailchimp, Kit, MailerLite, beehiiv, Resend, Buttondown, EmailOctopus, Substack | AlternativeTo pages rank for "X alternatives" and LLMs quote them | M | High for the effort | Founder account, agent drafts every field |
| SaaSHub: list day3, claim it, add the same alternatives | Same logic. SaaSHub "alternatives" pages rank well and are dofollow for verified products | S | Medium | Founder account, agent drafts |
| european-alternatives.eu (email marketing and transactional email categories) | Real, steady traffic from people actively leaving US tools. day3's EU hosting is the exact query | S | Medium | Agent submits via the form |
| G2 free profile (no paid tier) | LLMs and buyers read G2. Reviews come later from real customers; do not chase them now | S | Low now, rising | Founder account |
| Queue the slow launch sites now: BetaList, Uneed, DevHunt, Peerlist Launchpad, Microlaunch | Free queues run weeks to months. Booking now lands them in weeks 3 to 6 | S | Sets up later weeks | Founder accounts, agent fills forms |
| Reddit: one value post in r/mcp (draft in LAUNCH-KIT) | r/mcp is small but every reader is the target user of the MCP angle | S | Low to medium spike | Founder |
| Social profiles: create X, Bluesky and LinkedIn company page if missing, add them to `socialLinks` in `src/lib/site.ts` (`sameAs`) | Entity signal for AI answer engines, and the place launch traffic lands to follow along | S | Low direct, helps AI citations | Founder creates, agent wires sameAs |

KPI target for week 1: 15+ new referring domains submitted (not yet live), first referral sessions from MCP registries, measurement live.

### Week 2 (Dec 7 to Dec 13): Show HN and Indie Hackers

New source: **Hacker News**. One good Show HN is the biggest single traffic event available without an audience. HN readers are the exact persona: developers who send transactional mail and resent contact pricing.

| Item | Why | Effort | Impact | Owner |
|---|---|---|---|---|
| Engineering post on day3.app/blog before the Show HN: "Never send an email twice: idempotent sending with Postgres and a job queue" (the status-ledger claim, ambiguous errors going terminal instead of retrying) | Gives HN something technical to discuss and gives the Show HN comment a link that is not a sales page. Also a natural Node Weekly / Console.dev submission | M | Medium, plus a linkable page | Agent drafts from the app repo, founder edits |
| Show HN, **Tuesday Dec 8, about 8:00 to 9:00 US Eastern** (14:00 to 15:00 Danish time). Title and first comment in LAUNCH-KIT | Front page can mean thousands of visits in a day and dozens of later links from people who blog about it | S to write, the day itself is L (reply to every comment for 6 to 8 hours) | High if it lands, low if not | Founder only |
| HN rules to respect: link the homepage, post as Morten, be there to answer, no asks for upvotes. If it sinks with no discussion, it is fine to try once more weeks later with a different angle (the MCP server alone is a valid second Show HN) | Breaking rules gets the post flagged and the domain penalised | | | Founder |
| Indie Hackers: product page plus the milestone post (LAUNCH-KIT) on Thursday Dec 10 | IH readers are bootstrapped SaaS founders, the core buyer. Posts there are indexed and long-lived | S | Medium | Founder |
| Peerlist Launchpad (weekly, launches Monday) if the queued slot lands this week | Developer-heavy audience, decent profile link | S | Low to medium | Founder |
| HN comment strategy starts now (see "Ongoing" below) | | S daily | Compounding | Founder |

KPI target for week 2: referral sessions from news.ycombinator.com, signups by source, number of HN comments answered (aim: all of them).

### Week 3 (Dec 14 to Dec 20): Product Hunt and DevHunt, plus build-in-public

New source: **launch platforms with a daily or weekly leaderboard**.

| Item | Why | Effort | Impact | Owner |
|---|---|---|---|---|
| Product Hunt launch, **Tuesday Dec 15 at 00:01 Pacific**. Copy, maker comment and gallery list in LAUNCH-KIT. Use the HN learnings: lead with whatever got the most discussion | A permanent, high-authority listing page plus launch-day traffic. Featuring is curated now, so the page may not hit the homepage. Plan for the link and the long tail, treat a top-5 finish as a bonus | M prep, L on the day | Medium | Founder (must be his account, ideally with some PH activity before launch day) |
| Before launch: Morten spends 15 minutes a day on PH from Dec 8, commenting on other launches in dev tools. Accounts with no history get less reach | | S daily | Raises PH ceiling | Founder |
| DevHunt (dev tools only, weekly) if the queued week matches; otherwise whenever it lands | Small but precisely targeted, and listings are dofollow | S | Low to medium | Founder |
| Build in public starts: 3 posts a week on X and Bluesky, 2 on LinkedIn (drafts in LAUNCH-KIT, more generated weekly by the agent from the changelog and real numbers) | Owned audience that compounds. Every later launch gets easier | S per post | Low now, compounding | Founder posts, agent drafts |
| Announce the launch to day3's own product-update list (dogfooding the product) | The warmest audience there is | S | Low to medium | Founder |

Avoid launching anything new from Dec 21 to Jan 3. Traffic on every community drops by half or more.

### Week 4 (Dec 21 to Dec 27): Reddit value posts and the long-tail launch sites

New source: **Reddit**, done slowly and properly. Holiday week is quiet for launches but people still browse Reddit.

| Item | Why | Effort | Impact | Owner |
|---|---|---|---|---|
| r/SaaS post (draft in LAUNCH-KIT): the unit economics of a $1 plan | r/SaaS allows founder stories that teach something. Promotion-only posts get removed | S | Medium | Founder |
| r/BuyFromEU: a short post about an EU-hosted email tool, with the sub-processors named | Large, active sub that exists to surface European products. Read the sidebar for flair and product-post rules first | S | Medium | Founder |
| r/SideProject (self-promotion is the point of the sub) | Low effort, gets feedback | S | Low | Founder |
| r/webdev Showoff Saturday only (Saturday Dec 26 is fine, or Jan 2) | Promotion is allowed on Saturdays only, in that thread format | S | Low to medium | Founder |
| Fazier, TinyLaunch, Microlaunch (if slot lands), Uneed (if slot lands) | Each gives a modest dofollow link and a little traffic. Takes minutes | S each | Low | Agent fills forms, founder account |
| Repurpose two guides (see "Founder-led distribution" below): dev.to and Hashnode cross-posts with `canonical_url` pointing to day3.app | dev.to posts rank on their own and send readers back. Canonical keeps Google crediting day3.app | S each | Low to medium | Agent drafts, founder publishes under his name |

Reddit rules that apply everywhere: an account with real comment history (not a fresh one), roughly 1 promotional post per 10 genuine contributions, link in the post only where the sub allows it, otherwise in a comment if someone asks. Read each sub's sidebar on the day of posting. Rules change.

### Week 5 (Dec 28 to Jan 3): Build the linkable asset

New source: **a page other sites link to without being asked**. This is the asset that turns the next three weeks of outreach into links.

| Item | Why | Effort | Impact | Owner |
|---|---|---|---|---|
| **Newsletter pricing index** at `/pricing-index` (from SEO-PLAN). 15 tools, five list sizes (1k, 5k, 10k, 50k, 100k), monthly cost at one send a week. Every competitor figure carries a source link and a visible "checked on" date, reviewed quarterly. **Decision: build it.** It is the one exception to the no-competitor-prices rule, allowed only because the date is on the page. The copy in posts and emails still never prints a competitor figure; it links the index | Journalists, bloggers and "best newsletter tool" listicles need exactly this table and will cite the source. It is also the most quotable page an AI assistant could find for "cheapest newsletter tool for 10,000 subscribers" | L | High, slow burn | Agent builds and researches, founder signs off on every number |
| Downloadable CSV of the index plus a "cite this" line with the URL | Lowers the effort to cite, which is what earns the link | S | Raises link rate | Agent |
| **Embeddable cost calculator**: an iframe snippet of the existing calculator with a visible "Calculator by day3" brand link under it. Offer it on every calculator page | Bloggers who write about email pricing embed it and the link comes with it. Use the brand name as anchor text only (keyword anchors in widgets are a Google link-scheme risk) | M | Medium | Agent builds |
| Answer-first pass on the 12 compare pages and the GDPR guides: a 2 to 3 sentence direct answer at the top of each, matching the question in the title | AI assistants and featured snippets lift the first direct answer on a page. The GDPR guides already sit at positions 3 to 10, so this is the cheapest move to top 3 | M | Medium | Agent (on-site, but it is what makes AI citations happen) |
| New Year content seed: draft "Switching email tools in January: a checklist" for the first week of January, when tool budgets get reviewed | Timely, shareable, links to /migrate | S | Low to medium | Agent drafts |

### Week 6 (Jan 4 to Jan 10): Data story, digital PR, and price-hike outreach

New source: **other people's articles**. People are back at work and reviewing tool budgets.

| Item | Why | Effort | Impact | Owner |
|---|---|---|---|---|
| Publish the data story from the index: "What a 10,000 subscriber newsletter costs on 15 tools" on day3.app/blog, with 3 to 4 findings stated as patterns (for example: which pricing model gets expensive first as a list grows), not as competitor dollar figures in the headline | A story gives journalists and newsletter writers a reason to link today rather than someday | M | Medium to high | Agent drafts, founder approves |
| Pitch the story to newsletter-industry writers (Inbox Collective and similar) and to the authors of "best newsletter platform" posts. Template in LAUNCH-KIT | Industry writers cover pricing changes often and need sources | M | Medium | Founder sends, agent builds the list |
| **Outreach to price-hike posts**: find blog posts and threads from the last 18 months complaining about Mailchimp or Kit price changes. Send the author the calculator or index as a resource. Template in LAUNCH-KIT. 10 a day, personalised | These authors already link to alternatives. A useful, free calculator is easy to add | S per email | Medium | Agent finds and drafts, founder sends from his own address |
| **"Alternatives to X" list owners**: same, for listicles ranking on page one for "mailchimp alternatives", "kit alternatives", "resend alternatives", "beehiiv alternatives". Ask to be considered, with one honest line on where day3 is the wrong pick | Being on the page-one lists is the fastest route into AI answers for those queries | S per email | Medium to high | Agent finds and drafts, founder sends |
| Journalist request platforms: Qwoted, Featured, Source of Sources. Answer requests about email marketing, GDPR, deliverability and small SaaS | Occasional high-authority links for 15 minutes a day | S daily | Low to medium, lumpy | Founder answers, agent filters requests |
| Submit the engineering post and the pricing index to dev newsletters: Node Weekly, JavaScript Weekly (Cooperpress submit form), Console.dev (dev tools review), TLDR, Changelog News | Each issue reaches a large developer list. One pickup beats a week of posting | S | Medium if picked | Agent submits |

### Week 7 (Jan 11 to Jan 17): Free tools that earn links

New source: **utility traffic**. People search for checkers every day, and tools get linked from forums and docs.

| Item | Why | Effort | Impact | Owner |
|---|---|---|---|---|
| **SPF / DKIM / DMARC checker** at `/tools/dmarc-checker`: enter a domain, see the records, what is wrong and the exact fix. Server-side DNS lookup. Links to the existing SPF/DKIM/DMARC guide and the bulk-sender requirements | Searched daily, linked from forum answers and helpdesks, and directly on day3's buyer path (someone fixing DNS is about to send email) | M to L | High, durable | Agent builds |
| **Subject line checker**: length, preview text truncation on mobile, spam-trigger phrases from the same deterministic rules the app uses | Cheap to build, frequently shared | M | Medium | Agent builds |
| Second Show HN for the DMARC checker (it is a different thing, so it is allowed) or a "Show HN" only if the tool has something new to show, such as plain-language explanations | HN likes free tools with no signup | S | Medium | Founder |
| List the tools on Product Hunt as a separate small launch (free tools do well there), and in relevant awesome lists of DNS and email tools | More links, different audience | S | Low to medium | Founder (PH), agent (PRs) |
| r/emailmarketing value post (draft in LAUNCH-KIT). The checker can be mentioned only if the sub allows tools; otherwise no link at all | Builds Morten's reputation in the sub where buyers ask "which tool" | S | Low to medium | Founder |

### Week 8 (Jan 18 to Jan 24): Guest posts, podcasts, review, double down

New source: **other people's audiences, long form**.

| Item | Why | Effort | Impact | Owner |
|---|---|---|---|---|
| Pitch 10 indie and dev podcasts and newsletters with three concrete topics: "pricing by sends, and why $1 is the floor", "building an MCP server that cannot spam", "running a small EU SaaS on SES". Target shows that interview bootstrapped founders, plus MCP and AI-dev podcasts which are hungry for guests | Each episode is a link and a trust signal, and podcast show notes are read by LLMs | M | Medium, lagging | Founder (it is his voice), agent builds the list and drafts pitches |
| Two guest posts: one for a dev publication (dev.to featured, Hashnode, a company engineering blog that takes guests) on the Markdown dialect for AI-written email; one for a newsletter-operator blog on per-send vs per-subscriber pricing | Topical links from relevant sites, which is what moves rankings | L | Medium | Agent drafts, founder edits and pitches |
| Ask the first happy paying customers for an honest G2 or AlternativeTo review. No incentives | Reviews are read by buyers and by LLMs | S | Low to medium | Founder |
| 8-week review: rank every source by signups and referring domains, cut the bottom third, double the top two | | S | Sets the next 8 weeks | Agent prepares, founder decides |

---

## Ongoing, every week from the week it starts

### Hacker News comment strategy (from week 2)

- Morten's HN profile "about" field: one line on who he is and a link to day3.app. That is the only place the link lives by default.
- Answer in threads about Mailchimp or Kit pricing, SES, transactional email, deliverability, GDPR and MCP, where he has real experience. Add detail the thread lacks (SES quirks, bounce handling, double opt-in rules).
- Link day3 only when someone asks for a tool, and say "I built this" in the same sentence.
- 3 to 5 good comments a week is plenty. Karma and recognition are what make the next Show HN land.

### Price-hike outbound (from week 1, 15 minutes a day)

Search X, Reddit, HN, Bluesky and LinkedIn for people saying their email tool just got expensive. Reply with something useful first: a quick answer to their actual question, then the calculator for their list size. Never a cold pitch, never a competitor price in the reply. The calculator shows the dated figures. F5Bot alerts feed this.

### Founder-led content distribution (from week 3)

Every guide and every engineering post ships in five shapes, all drafted by the agent:

1. The page on day3.app (canonical).
2. An X and Bluesky thread: the 5 most useful lines, link at the end.
3. A LinkedIn post: one story, one lesson, link in the first comment.
4. A dev.to and Hashnode cross-post with `canonical_url` set to the day3.app page (deliverability and engineering posts only).
5. Saved Reddit and HN answers: when someone asks the question the guide answers, reply with the answer and link the guide.

Existing guides to repurpose first, in this order: GDPR opt-in vs opt-out (already ranking), GDPR double opt-in (already ranking), why email goes to spam, SPF/DKIM/DMARC explained, migrate a list without losing deliverability, per-subscriber vs per-send pricing.

### Getting cited by AI assistants

What actually moves this:

- **Be on the pages LLMs read**: AlternativeTo, SaaSHub, G2, page-one "alternatives" listicles, Reddit threads, GitHub awesome lists, MCP registries. Weeks 1, 4 and 6 cover these.
- **Answer-first pages**: the question in the H1, the answer in the first two sentences, numbers from the ladder. Week 5 pass.
- **llms.txt and llms-full.txt** already exist. Keep them in step with every new page (SEO-PLAN rule).
- **Bing**: ChatGPT search and Copilot use Bing. Verify in Bing Webmaster Tools (week 1), keep IndexNow pinging.
- **Entity consistency**: same one-liner, same founder name, same company name (Pradsgaard Labs EMV) everywhere, with `sameAs` links to every profile.
- **Test monthly**: ask ChatGPT, Claude, Perplexity and Gemini 10 fixed questions ("cheapest newsletter tool for 10,000 subscribers", "EU hosted alternative to Mailchimp", "email tool with MCP server", "pay per email sent newsletter", "GDPR compliant newsletter tool", and five more). Log whether day3 is named and which source is cited. The cited sources are the next outreach targets.

---

## KPIs and how to measure them

Review every Monday. Agent compiles the numbers into a short table, founder reads it in 5 minutes.

| KPI | Where | How |
|---|---|---|
| Referral sessions by source | GA4 property 542844170, Reports, Acquisition, Traffic acquisition, dimension "Session source" | Compare last 7 days to the previous 7 |
| Launch and AI-assistant traffic | GA4 custom channel groups (create in week 1): "AI assistants" (source matches `chatgpt|openai|perplexity|claude|gemini|copilot|you\.com`), "Launch sites" (`producthunt|ycombinator|indiehackers|betalist|uneed|peerlist|devhunt|microlaunch|fazier|tinylaunch`), "Directories" (`alternativeto|saashub|g2|european-alternatives`), "MCP registries" (`smithery|glama|mcp\.so|pulsemcp|mcpservers|modelcontextprotocol|cursor\.directory`) | Weekly sessions per group |
| Signups by first source | The existing signup conversion tracking, broken down by session source and landing page | Weekly signups per channel group. This is the number that decides what to double down on |
| Non-brand organic clicks and impressions | Search Console, Performance, filter query "does not contain" `day3` | Weekly, plus impressions per URL prefix (/compare, /pricing/for, /blog, calculators) |
| Average position for the GDPR cluster | Search Console, filter page contains `/blog/gdpr` | Weekly. Goal: top 3 |
| Referring domains | Ahrefs Webmaster Tools (free) and Bing Webmaster Tools backlinks; Search Console Links report as a lagging check | Weekly count, plus a list of new ones |
| Listings live | A simple checklist in this file (below) | Weekly |
| AI citations | The monthly 10-question test above | Monthly count of assistants naming day3 |

### UTM convention

Use on links where we control the URL (launch posts, social, email, outreach). Do not add UTMs to awesome-list PRs or registries; maintainers dislike them and GA4 reads the referrer anyway.

`?utm_source=<site>&utm_medium=<launch|community|social|email|directory>&utm_campaign=<launch-2026-12|pricing-index|dmarc-tool>`

Examples: `utm_source=producthunt&utm_medium=launch&utm_campaign=launch-2026-12`, `utm_source=reddit&utm_medium=community&utm_campaign=launch-2026-12`.

### Targets (targets, not forecasts)

The baseline is about 2 organic clicks a week and close to zero referral traffic.

| Week | Weekly visits from off-site sources | New live referring domains (cumulative) | Non-brand organic clicks / week |
|---|---|---|---|
| 1 | 30+ | 5 | baseline |
| 2 | 300+ in Show HN week (spiky, it will drop) | 10 | baseline |
| 3 | 200+ | 18 | small lift |
| 4 | 100+ | 25 | small lift |
| 5 | 100+ | 28 | 5+ |
| 6 | 150+ | 35 | 8+ |
| 7 | 200+ | 42 | 12+ |
| 8 | 200+ | 50 | 15+ |

"Week over week" means the floor rises: the post-spike baseline in week N should beat the post-spike baseline in week N minus 2. Spikes are the bonus. The floor is the goal.

---

## Listing checklist

Tick as each goes live and paste the URL.

MCP ecosystem
- [ ] Official MCP Registry
- [ ] Smithery
- [ ] Glama
- [ ] mcp.so
- [ ] PulseMCP
- [ ] mcpservers.org
- [ ] cursor.directory
- [ ] awesome-mcp-servers PR merged
- [ ] remote MCP server list PR merged

Directories
- [ ] AlternativeTo (plus alternative-of links on 8 competitors)
- [ ] SaaSHub (claimed)
- [ ] european-alternatives.eu
- [ ] G2 free profile
- [ ] Indie Hackers product page

Launch sites
- [ ] Show HN
- [ ] Product Hunt
- [ ] BetaList
- [ ] Uneed
- [ ] Peerlist Launchpad
- [ ] DevHunt
- [ ] Microlaunch
- [ ] Fazier
- [ ] TinyLaunch

Communities
- [ ] r/mcp
- [ ] r/SaaS
- [ ] r/BuyFromEU
- [ ] r/SideProject
- [ ] r/webdev Showoff Saturday
- [ ] r/emailmarketing

Assets
- [ ] Engineering post (idempotent sending)
- [ ] Newsletter pricing index
- [ ] Embeddable calculator
- [ ] DMARC checker
- [ ] Subject line checker

---

## The first 7 days, in order

1. **MCP registries and awesome-mcp-servers PR.** Agent, needs a DNS TXT record and the founder's GitHub for the PR.
2. **AlternativeTo, SaaSHub, european-alternatives.eu, G2.** Agent drafts every field; founder's accounts for AlternativeTo, SaaSHub and G2.
3. **Measurement.** GA4 channel groups, Bing Webmaster Tools, Ahrefs Webmaster Tools, F5Bot alerts. Agent, with the founder's Google and Microsoft logins once.
4. **Book the slow queues** (BetaList, Uneed, DevHunt, Peerlist, Microlaunch) and create the Product Hunt draft for Dec 15. Founder accounts.
5. **Write the engineering post and rehearse the Show HN** for Tue Dec 8, and post in r/mcp this week. Agent drafts; founder edits, posts and answers.
