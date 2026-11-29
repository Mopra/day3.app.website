import { Resolver } from "node:dns/promises";
import { NextResponse, type NextRequest } from "next/server";

import {
  COMMON_DKIM_SELECTORS,
  analyzeDkim,
  analyzeDmarc,
  analyzeMx,
  analyzeSpf,
  bulkRequirements,
  findDmarc,
  findSpf,
  normalizeDomain,
  normalizeSelector,
  organizationalDomain,
  spfLookupTerms,
  type DkimProbe,
  type DnsCheckError,
  type DnsCheckResult,
  type LookupState,
  type SpfLookupCount,
} from "@/lib/dns-check";

/**
 * GET /api/tools/dns-check?domain=example.com&selector=s1
 *
 * The server half of /tools/dmarc-checker. It resolves exactly these names and
 * nothing else: TXT and MX on the domain, TXT on _dmarc.<domain> (and on the
 * parent domain's _dmarc when a subdomain has none), TXT on
 * <selector>._domainkey.<domain>, and TXT on the include: targets of the SPF
 * record, which is the only way to count its DNS lookups honestly.
 *
 * Kept cheap on purpose: strict input validation, a per-instance rate limit,
 * a hard deadline, and CDN caching on success so a domain shared in a forum
 * thread costs one lookup, not one per reader.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;

const DEADLINE_MS = 10_000;
const CACHE_OK = "public, max-age=60, s-maxage=300, stale-while-revalidate=600";
const CACHE_BAD_INPUT = "public, max-age=3600, s-maxage=86400";
const NO_STORE = "no-store";

/* Best-effort rate limit. Per serverless instance, so it is a speed bump for a
   script hammering one instance rather than a guarantee, which is all a free,
   read-only DNS lookup needs. */
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 20;
const hits = new Map<string, { count: number; reset: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  if (hits.size > 5_000) {
    for (const [key, value] of hits) if (value.reset < now) hits.delete(key);
  }
  const entry = hits.get(ip);
  if (!entry || entry.reset < now) {
    hits.set(ip, { count: 1, reset: now + WINDOW_MS });
    return false;
  }
  entry.count++;
  return entry.count > MAX_PER_WINDOW;
}

function clientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip") ?? "unknown";
}

function json(body: DnsCheckResult | DnsCheckError, status: number, cache: string) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": cache,
      "X-Robots-Tag": "noindex",
    },
  });
}

function errorCode(e: unknown): string {
  if (typeof e === "object" && e !== null && "code" in e) {
    return String((e as { code: unknown }).code);
  }
  return "";
}

type TxtResult = { state: LookupState; nxdomain: boolean; records: string[] };

async function lookupTxt(resolver: Resolver, name: string): Promise<TxtResult> {
  try {
    const rows = await resolver.resolveTxt(name);
    return { state: "ok", nxdomain: false, records: rows.map((chunks) => chunks.join("")) };
  } catch (e) {
    const code = errorCode(e);
    if (code === "ENODATA") return { state: "none", nxdomain: false, records: [] };
    if (code === "ENOTFOUND") return { state: "none", nxdomain: true, records: [] };
    return { state: "error", nxdomain: false, records: [] };
  }
}

type MxResult = {
  state: LookupState;
  nxdomain: boolean;
  records: { exchange: string; priority: number }[];
};

async function lookupMx(resolver: Resolver, name: string): Promise<MxResult> {
  try {
    const rows = await resolver.resolveMx(name);
    return {
      state: "ok",
      nxdomain: false,
      records: rows.map((r) => ({
        exchange: r.exchange.toLowerCase().replace(/\.$/, ""),
        priority: r.priority,
      })),
    };
  } catch (e) {
    const code = errorCode(e);
    if (code === "ENODATA") return { state: "none", nxdomain: false, records: [] };
    if (code === "ENOTFOUND") return { state: "none", nxdomain: true, records: [] };
    return { state: "error", nxdomain: false, records: [] };
  }
}

/** Walks the SPF include tree, counting lookups. Stops at 11 or 20 fetches. */
async function countSpfLookups(resolver: Resolver, record: string): Promise<SpfLookupCount> {
  const result: SpfLookupCount = { count: 0, truncated: false, brokenIncludes: [] };
  let fetches = 0;

  async function walk(spf: string, depth: number): Promise<void> {
    for (const term of spfLookupTerms(spf)) {
      result.count++;
      if (result.count > 10) return;
      if (term.kind !== "include" && term.kind !== "redirect") continue;
      const target = term.target;
      // Macros (%{d}) expand per message; they can't be followed from here.
      if (!target || target.includes("%")) continue;
      if (depth >= 6 || fetches >= 20) {
        result.truncated = true;
        continue;
      }
      fetches++;
      const txt = await lookupTxt(resolver, target);
      if (txt.state === "error") {
        result.truncated = true;
        continue;
      }
      const nested = findSpf(txt.records);
      if (nested.length !== 1) {
        result.brokenIncludes.push(target);
        continue;
      }
      await walk(nested[0], depth + 1);
      if (result.count > 10) return;
    }
  }

  await walk(record, 0);
  return result;
}

async function runChecks(
  resolver: Resolver,
  domain: string,
  selector: string | null,
): Promise<DnsCheckResult | DnsCheckError> {
  const org = organizationalDomain(domain);
  const common: string[] = [...COMMON_DKIM_SELECTORS];
  const selectors: string[] = selector
    ? [selector, ...common.filter((s) => s !== selector)]
    : common;

  const [apex, mx, dmarcOwn, probes] = await Promise.all([
    lookupTxt(resolver, domain),
    lookupMx(resolver, domain),
    lookupTxt(resolver, `_dmarc.${domain}`),
    Promise.all(
      selectors.map(async (s): Promise<DkimProbe> => {
        const txt = await lookupTxt(resolver, `${s}._domainkey.${domain}`);
        return { selector: s, state: txt.state, records: txt.records };
      }),
    ),
  ]);

  if (apex.nxdomain && mx.nxdomain) {
    return { error: `${domain} doesn't exist in DNS. Check the spelling.` };
  }

  // A subdomain without a DMARC record of its own is covered by its parent's.
  let dmarcRecords = findDmarc(dmarcOwn.records);
  let dmarcName = `_dmarc.${domain}`;
  let dmarcState: LookupState = dmarcOwn.state;
  if (!dmarcRecords.length && org !== domain) {
    const parent = await lookupTxt(resolver, `_dmarc.${org}`);
    const inherited = findDmarc(parent.records);
    if (inherited.length) {
      dmarcRecords = inherited;
      dmarcName = `_dmarc.${org}`;
      dmarcState = parent.state;
    } else if (parent.state === "error") {
      dmarcState = "error";
    }
  }

  const spfRecords = findSpf(apex.records);
  const lookups = spfRecords.length === 1 ? await countSpfLookups(resolver, spfRecords[0]) : null;

  const spf = analyzeSpf({
    domain,
    zone: org,
    state: apex.state,
    txt: apex.records,
    lookups,
    mxHosts: mx.records.map((r) => r.exchange),
  });
  const dmarc = analyzeDmarc({
    domain,
    org,
    state: dmarcState,
    records: dmarcRecords,
    recordName: dmarcName,
  });
  const dkim = analyzeDkim({ domain, probes, userSelector: selector });
  const mxCheck = analyzeMx({ domain, state: mx.state, records: mx.records });

  return {
    domain,
    checkedAt: new Date().toISOString(),
    checks: [spf, dkim, dmarc, mxCheck],
    bulk: bulkRequirements(spf, dkim, dmarc),
    selectorsTried: selectors,
  };
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const rawDomain = params.get("domain") ?? "";
  const rawSelector = params.get("selector") ?? "";

  if (rawDomain.length > 300 || rawSelector.length > 100) {
    return json({ error: "That input is too long." }, 400, CACHE_BAD_INPUT);
  }

  const domain = normalizeDomain(rawDomain);
  if (!domain.ok) return json({ error: domain.error }, 400, CACHE_BAD_INPUT);
  const selector = normalizeSelector(rawSelector);
  if (!selector.ok) return json({ error: selector.error }, 400, CACHE_BAD_INPUT);

  if (rateLimited(clientIp(req))) {
    return json({ error: "That's a lot of checks in one minute. Wait a moment and try again." }, 429, NO_STORE);
  }

  const resolver = new Resolver({ timeout: 3_000, tries: 1 });
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const outcome = await Promise.race([
      runChecks(resolver, domain.domain, selector.selector),
      new Promise<"timeout">((resolve) => {
        timer = setTimeout(() => resolve("timeout"), DEADLINE_MS);
      }),
    ]);
    if (outcome === "timeout") {
      resolver.cancel();
      return json({ error: "DNS took too long to answer. Try again in a moment." }, 504, NO_STORE);
    }
    if ("error" in outcome) {
      return json(outcome, 404, "public, max-age=60, s-maxage=60");
    }
    return json(outcome, 200, CACHE_OK);
  } catch {
    return json({ error: "Something went wrong reading DNS. Try again in a moment." }, 500, NO_STORE);
  } finally {
    clearTimeout(timer);
  }
}
