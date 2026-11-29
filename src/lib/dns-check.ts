/**
 * The SPF, DKIM and DMARC checker at /tools/dmarc-checker.
 *
 * Everything here is pure: parsing, validation and the plain-language verdicts.
 * The DNS lookups themselves live in app/api/tools/dns-check/route.ts, which is
 * the only place allowed to touch the network. The client component imports
 * the types and `normalizeDomain` from here, so the browser and the server
 * agree on what counts as a domain before a request is ever sent.
 */

export type CheckStatus = "pass" | "warn" | "fail";
export type ItemStatus = CheckStatus | "info";

export type CheckItem = { status: ItemStatus; text: string };

/** One DNS record the reader can copy into their DNS panel as is. */
export type RecordFix = {
  /** What adding or changing this record does, as a short instruction. */
  label: string;
  type: "TXT";
  /** The fully qualified record name. */
  name: string;
  /** What most DNS panels want in the Host field ("@" for the domain itself). */
  host: string;
  value: string;
  note?: string;
};

export type DnsCheck = {
  key: "spf" | "dmarc" | "dkim" | "mx";
  title: string;
  status: CheckStatus;
  /** The record exists and is usable. Feeds the bulk sender checklist. */
  ok: boolean;
  headline: string;
  found: { name: string; value: string }[];
  items: CheckItem[];
  fix: RecordFix | null;
  /** How to fix it when no single record does the job. */
  advice: string | null;
};

export type BulkRequirement = { status: ItemStatus; text: string; detail: string };

export type DnsCheckResult = {
  domain: string;
  checkedAt: string;
  checks: DnsCheck[];
  bulk: BulkRequirement[];
  selectorsTried: string[];
};

export type DnsCheckError = { error: string };

/** Whether a lookup answered with records, answered with nothing, or failed. */
export type LookupState = "ok" | "none" | "error";

export const DMARC_CHECKER_UPDATED = "2026-11-29";

/**
 * Selectors tried when the reader doesn't give one. DKIM keys live at
 * <selector>._domainkey.<domain>, and nothing in DNS lists the selectors a
 * domain uses, so the only way to find a key without being told is to guess.
 * These are the ones the big providers hand out.
 */
export const COMMON_DKIM_SELECTORS = [
  "google",
  "selector1",
  "selector2",
  "k1",
  "k2",
  "s1",
  "s2",
  "default",
  "resend",
  "amazonses",
  "mail",
  "dkim",
  "smtp",
  "mandrill",
] as const;

/* ------------------------------------------------------------------ input */

const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const TLD = /^(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/;

/** Names that never resolve on the public internet, or shouldn't be asked about. */
const RESERVED_TLDS = new Set([
  "localhost",
  "local",
  "localdomain",
  "internal",
  "intranet",
  "private",
  "corp",
  "home",
  "lan",
  "test",
  "example",
  "invalid",
  "arpa",
  "onion",
  "alt",
]);

export type DomainParse = { ok: true; domain: string } | { ok: false; error: string };

/**
 * Turns whatever the reader typed into a bare domain, or refuses it.
 *
 * Forgiving about shape (a pasted URL, an email address, a trailing dot, a
 * leading www.) and strict about content: public hostnames only, no IP
 * addresses, no private or reserved names, at most 253 characters.
 */
export function normalizeDomain(raw: string): DomainParse {
  const invalid = { ok: false as const, error: "That doesn't look like a domain. Try something like example.com." };
  let s = String(raw ?? "").trim().toLowerCase();
  if (!s) return { ok: false, error: "Enter a domain, like example.com." };
  if (s.length > 300) return invalid;

  s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//, "");
  const at = s.lastIndexOf("@");
  if (at !== -1) s = s.slice(at + 1);
  s = s.split(/[/?#\s]/)[0] ?? "";
  s = s.replace(/:\d*$/, "").replace(/\.+$/, "");
  if (s.startsWith("www.")) s = s.slice(4);

  // An internationalised name goes to its punycode form, which is what DNS holds.
  if (/[^ -~]/.test(s)) {
    try {
      s = new URL(`http://${s}`).hostname;
    } catch {
      return invalid;
    }
  }

  if (s.length < 4 || s.length > 253) return invalid;
  const labels = s.split(".");
  if (labels.length < 2 || !labels.every((label) => LABEL.test(label))) return invalid;
  const tld = labels[labels.length - 1];
  if (!TLD.test(tld)) return invalid;
  if (RESERVED_TLDS.has(tld)) {
    return { ok: false, error: "That is a private or reserved name, not a public domain." };
  }
  return { ok: true, domain: s };
}

const SELECTOR =
  /^[a-z0-9](?:[a-z0-9_-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9_-]{0,61}[a-z0-9])?){0,2}$/;

export type SelectorParse = { ok: true; selector: string | null } | { ok: false; error: string };

/** An optional DKIM selector. A pasted full name ("s1._domainkey.x.com") is trimmed. */
export function normalizeSelector(raw: string | null | undefined): SelectorParse {
  let s = String(raw ?? "").trim().toLowerCase();
  if (!s) return { ok: true, selector: null };
  const cut = s.indexOf("._domainkey");
  if (cut !== -1) s = s.slice(0, cut);
  if (s.length > 63 || !SELECTOR.test(s)) {
    return { ok: false, error: "A DKIM selector is a short name like s1 or google, without dots or spaces." };
  }
  return { ok: true, selector: s };
}

// Second-level suffixes where the registrable name is the third label from the
// right. Copied from the app's risk review; not a full public suffix list, and
// only used to find where an inherited DMARC record lives.
const MULTIPART_SUFFIXES = new Set([
  "com.au", "net.au", "org.au", "edu.au", "gov.au", "co.uk", "org.uk", "me.uk",
  "co.nz", "co.za", "co.jp", "co.in", "co.kr", "com.br", "com.mx", "com.ar",
  "com.sg", "com.hk", "com.tw", "com.cn", "com.tr", "com.pl",
]);

/** "example.com" from "news.example.com"; "example.co.uk" from "mail.example.co.uk". */
export function organizationalDomain(domain: string): string {
  const parts = domain.split(".");
  if (parts.length <= 2) return domain;
  const take = MULTIPART_SUFFIXES.has(parts.slice(-2).join(".")) ? 3 : 2;
  return parts.slice(-take).join(".");
}

/** The Host field a DNS panel for `zone` wants for `name`. */
function hostFor(name: string, zone: string): string {
  if (name === zone) return "@";
  if (name.endsWith(`.${zone}`)) return name.slice(0, -(zone.length + 1));
  return name;
}

function worst(items: CheckItem[]): CheckStatus {
  if (items.some((i) => i.status === "fail")) return "fail";
  if (items.some((i) => i.status === "warn")) return "warn";
  return "pass";
}

/** Splits a tag=value; record (DMARC, DKIM) into a map. First occurrence wins. */
export function parseTags(record: string): Map<string, string> {
  const tags = new Map<string, string>();
  for (const part of record.split(";")) {
    const i = part.indexOf("=");
    if (i === -1) continue;
    const key = part.slice(0, i).trim().toLowerCase();
    const value = part.slice(i + 1).trim();
    if (key && !tags.has(key)) tags.set(key, value);
  }
  return tags;
}

/* -------------------------------------------------------------------- SPF */

export function findSpf(txt: string[]): string[] {
  return txt.filter((r) => /^v=spf1(\s|$)/i.test(r.trim()));
}

function spfTerms(record: string): string[] {
  return record.trim().split(/\s+/).slice(1).filter(Boolean);
}

function buildSpf(terms: string[]): string {
  return ["v=spf1", ...terms].join(" ");
}

export type SpfLookupTerm = {
  kind: "include" | "redirect" | "a" | "mx" | "ptr" | "exists";
  target: string | null;
};

/**
 * The terms in an SPF record that cost a DNS lookup, in order. RFC 7208 caps
 * these at ten per evaluation, nested includes counted.
 */
export function spfLookupTerms(record: string): SpfLookupTerm[] {
  const out: SpfLookupTerm[] = [];
  for (const raw of spfTerms(record)) {
    const lower = raw.toLowerCase();
    if (lower.startsWith("redirect=")) {
      out.push({ kind: "redirect", target: lower.slice("redirect=".length) || null });
      continue;
    }
    const term = lower.replace(/^[+\-~?]/, "");
    if (term.startsWith("include:")) out.push({ kind: "include", target: term.slice(8) || null });
    else if (term.startsWith("exists:")) out.push({ kind: "exists", target: null });
    else if (/^a($|[:/])/.test(term)) out.push({ kind: "a", target: null });
    else if (/^mx($|[:/])/.test(term)) out.push({ kind: "mx", target: null });
    else if (/^ptr($|:)/.test(term)) out.push({ kind: "ptr", target: null });
  }
  return out;
}

export type SpfLookupCount = {
  /** Stops counting at 11: past ten, the exact number no longer matters. */
  count: number;
  /** Some includes were too deep or didn't answer, so the count is a floor. */
  truncated: boolean;
  /** Includes that resolve to no SPF record, or to more than one. */
  brokenIncludes: string[];
};

const SPF_PROVIDERS: [string, string][] = [
  ["amazonses.com", "Amazon SES"],
  ["_spf.google.com", "Google Workspace"],
  ["spf.protection.outlook.com", "Microsoft 365"],
  ["sendgrid.net", "SendGrid"],
  ["mailgun.org", "Mailgun"],
  ["servers.mcsv.net", "Mailchimp"],
  ["spf.mandrillapp.com", "Mandrill"],
  ["spf.brevo.com", "Brevo"],
  ["sendinblue.com", "Brevo"],
  ["spf.mtasv.net", "Postmark"],
  ["_spf.mlsend.com", "MailerLite"],
  ["spf.mailjet.com", "Mailjet"],
  ["sparkpostmail.com", "SparkPost"],
  ["hubspotemail.net", "HubSpot"],
  ["_spf.salesforce.com", "Salesforce"],
  ["mail.zendesk.com", "Zendesk"],
  ["spf.messagingengine.com", "Fastmail"],
  ["zoho.com", "Zoho"],
  ["zoho.eu", "Zoho"],
];

function spfProviders(record: string): string[] {
  const names = new Set<string>();
  for (const term of spfLookupTerms(record)) {
    const target = term.target;
    if (term.kind !== "include" || !target) continue;
    const hit = SPF_PROVIDERS.find(([d]) => target === d || target.endsWith(`.${d}`));
    if (hit) names.add(hit[1]);
  }
  return [...names];
}

function suggestSpf(mxHosts: string[]): { value: string; note: string } {
  const has = (d: string) => mxHosts.some((h) => h === d || h.endsWith(`.${d}`));
  const others =
    "Add one include: for every other service that sends as you, such as your newsletter tool or your app's email provider. Each one publishes its exact include in its setup guide.";
  if (has("google.com") || has("googlemail.com")) {
    return {
      value: "v=spf1 include:_spf.google.com ~all",
      note: `Your MX records say Google Workspace handles your mail, so this authorizes Google. ${others}`,
    };
  }
  if (has("outlook.com")) {
    return {
      value: "v=spf1 include:spf.protection.outlook.com ~all",
      note: `Your MX records say Microsoft 365 handles your mail, so this authorizes Microsoft. ${others}`,
    };
  }
  return {
    value: "v=spf1 mx ~all",
    note: `This authorizes the servers in your MX records. ${others}`,
  };
}

function isAllTerm(term: string): boolean {
  return /^[+\-~?]?all$/i.test(term);
}

/** Folds several SPF records into one, keeping every mechanism once. */
function mergeSpf(records: string[]): string {
  const seen = new Set<string>();
  const terms: string[] = [];
  for (const record of records) {
    for (const term of spfTerms(record)) {
      const key = term.toLowerCase();
      if (isAllTerm(term) || seen.has(key)) continue;
      seen.add(key);
      terms.push(term);
    }
  }
  return buildSpf([...terms, "~all"]);
}

export function analyzeSpf({
  domain,
  zone,
  state,
  txt,
  lookups,
  mxHosts,
}: {
  domain: string;
  /** The zone the reader's DNS panel is for, used for the Host field. */
  zone: string;
  state: LookupState;
  txt: string[];
  lookups: SpfLookupCount | null;
  mxHosts: string[];
}): DnsCheck {
  const base = { key: "spf" as const, title: "SPF" };
  const host = hostFor(domain, zone);
  const records = findSpf(txt);
  const found = records.map((value) => ({ name: domain, value }));

  if (state === "error") {
    return {
      ...base,
      status: "warn",
      ok: false,
      headline: "We couldn't read this domain's TXT records. DNS didn't answer in time, so try again.",
      found,
      items: [],
      fix: null,
      advice: null,
    };
  }

  if (records.length === 0) {
    const suggestion = suggestSpf(mxHosts);
    return {
      ...base,
      status: "fail",
      ok: false,
      headline: "No SPF record. Receivers can't tell which servers may send email for this domain.",
      found,
      items: [{ status: "fail", text: `There is no TXT record starting with v=spf1 on ${domain}.` }],
      fix: {
        label: "Add an SPF record",
        type: "TXT",
        name: domain,
        host,
        value: suggestion.value,
        note: suggestion.note,
      },
      advice: null,
    };
  }

  if (records.length > 1) {
    return {
      ...base,
      status: "fail",
      ok: false,
      headline: `${records.length} SPF records. Receivers treat more than one as a permanent error, so SPF fails for every email.`,
      found,
      items: [
        {
          status: "fail",
          text: "Only one v=spf1 record is allowed per name. Merge them into one and delete the rest.",
        },
      ],
      fix: {
        label: "Replace them with one merged record",
        type: "TXT",
        name: domain,
        host,
        value: mergeSpf(records),
        note: "Delete the existing SPF records first, then add this one. It keeps every include from the old records.",
      },
      advice: null,
    };
  }

  const record = records[0];
  const terms = spfTerms(record);
  const items: CheckItem[] = [];
  let fix: RecordFix | null = null;
  let advice: string | null = null;
  const fixWith = (label: string, value: string, note?: string): RecordFix => ({
    label,
    type: "TXT",
    name: domain,
    host,
    value,
    note,
  });

  const providers = spfProviders(record);
  if (providers.length) {
    items.push({ status: "info", text: `Authorizes ${providers.join(", ")}.` });
  }

  const allTerm = [...terms].reverse().find(isAllTerm);
  const redirect = terms.find((t) => /^redirect=/i.test(t));
  if (allTerm) {
    const qualifier = allTerm.length === 3 ? "+" : allTerm[0];
    const softened = buildSpf(terms.map((t) => (t === allTerm ? "~all" : t)));
    if (qualifier === "-") {
      items.push({ status: "pass", text: "Ends in -all: mail from any server not listed should be rejected." });
    } else if (qualifier === "~") {
      items.push({
        status: "pass",
        text: "Ends in ~all (soft fail): mail from servers not listed is marked as suspicious. This is the common, safe setting.",
      });
    } else if (qualifier === "?") {
      items.push({
        status: "warn",
        text: "Ends in ?all (neutral): it says nothing about servers not listed, so it protects nothing.",
      });
      fix = fixWith("Change ?all to ~all", softened);
    } else {
      items.push({
        status: "fail",
        text: "Ends in +all: every server on the internet may send as this domain, so anyone can fake it and still pass SPF.",
      });
      fix = fixWith("Change +all to ~all", softened);
    }
  } else if (redirect) {
    items.push({
      status: "pass",
      text: `Has no all of its own and hands off to ${redirect.slice("redirect=".length)} with redirect=.`,
    });
  } else {
    items.push({
      status: "warn",
      text: "Has no all at the end, so servers not listed get a neutral result.",
    });
    fix = fixWith("Add ~all to the end", buildSpf([...terms, "~all"]));
  }

  if (lookups) {
    const n = lookups.count;
    if (n > 10) {
      items.push({
        status: "fail",
        text: "Needs more than 10 DNS lookups. The limit is 10, and past it receivers return a permanent error, so SPF fails for every email.",
      });
      advice =
        "Each include, a, mx, ptr, exists and redirect costs a lookup, and so does everything inside the includes. Remove includes for services you no longer use. Then move a sending service onto its own subdomain (news.example.com for your newsletter tool, for example), which gets an SPF record and a budget of its own.";
    } else if (n >= 9) {
      items.push({
        status: "warn",
        text: `Uses ${n} of the 10 DNS lookups SPF allows. One more include and it breaks.`,
      });
    } else {
      items.push({ status: "pass", text: `Uses ${n} of the 10 DNS lookups SPF allows.` });
    }
    if (lookups.truncated) {
      items.push({
        status: "info",
        text: "Some includes nest too deep or didn't answer, so the real count may be higher.",
      });
    }
    for (const broken of lookups.brokenIncludes) {
      items.push({
        status: "fail",
        text: `include:${broken} doesn't lead to a single SPF record. Receivers treat a broken include as a permanent error.`,
      });
    }
  }

  if (spfLookupTerms(record).some((t) => t.kind === "ptr")) {
    items.push({
      status: "warn",
      text: "Uses ptr, which the SPF standard says not to use. It is slow, and some receivers skip it.",
    });
  }

  const status = worst(items);
  return {
    ...base,
    status,
    ok: status !== "fail",
    headline:
      status === "pass"
        ? "One valid SPF record."
        : status === "warn"
          ? "SPF works, but needs attention."
          : "SPF is set up, but it fails.",
    found,
    items,
    fix,
    advice,
  };
}

/* ------------------------------------------------------------------ DMARC */

export function findDmarc(txt: string[]): string[] {
  return txt.filter((r) => /^v\s*=\s*dmarc1\s*(;|$)/i.test(r.trim()));
}

const DMARC_ORDER = ["v", "p", "sp", "pct", "rua", "ruf", "adkim", "aspf", "fo", "rf", "ri"];

function buildDmarc(tags: Map<string, string>): string {
  const keys = [
    ...DMARC_ORDER.filter((k) => tags.has(k)),
    ...[...tags.keys()].filter((k) => !DMARC_ORDER.includes(k)),
  ];
  return keys.map((k) => `${k}=${k === "v" ? "DMARC1" : tags.get(k)}`).join("; ");
}

const POLICIES = new Set(["none", "quarantine", "reject"]);

export function analyzeDmarc({
  domain,
  org,
  state,
  records,
  recordName,
}: {
  domain: string;
  org: string;
  state: LookupState;
  /** DMARC records found, on the domain itself or inherited from `org`. */
  records: string[];
  /** Where `records` were found. */
  recordName: string;
}): DnsCheck {
  const base = { key: "dmarc" as const, title: "DMARC" };
  const inherited = recordName !== `_dmarc.${domain}`;
  const found = records.map((value) => ({ name: recordName, value }));
  const reportAddress = `mailto:dmarc-reports@${org}`;

  if (state === "error" && records.length === 0) {
    return {
      ...base,
      status: "warn",
      ok: false,
      headline: "We couldn't read the DMARC record. DNS didn't answer in time, so try again.",
      found,
      items: [],
      fix: null,
      advice: null,
    };
  }

  if (records.length === 0) {
    const name = `_dmarc.${org}`;
    return {
      ...base,
      status: "fail",
      ok: false,
      headline: "No DMARC record. Nothing tells receivers what to do with email that fakes this domain.",
      found,
      items: [
        {
          status: "fail",
          text: "Gmail and Yahoo require a DMARC record from anyone sending them 5,000 or more emails a day, and many receivers treat unauthenticated mail from a domain without one with more suspicion.",
        },
      ],
      fix: {
        label: "Add a DMARC record",
        type: "TXT",
        name,
        host: hostFor(name, org),
        value: `v=DMARC1; p=none; rua=${reportAddress}`,
        note: `p=none only monitors, so it can't block your own mail while you set up. Create the dmarc-reports@${org} mailbox (or use an address you already read), because reports arrive there daily as XML. Move to p=quarantine once the reports show only your own services.`,
      },
      advice: null,
    };
  }

  if (records.length > 1) {
    return {
      ...base,
      status: "fail",
      ok: false,
      headline: `${records.length} DMARC records. Receivers ignore DMARC entirely when there is more than one.`,
      found,
      items: [{ status: "fail", text: `Keep one record at ${recordName} and delete the others.` }],
      fix: null,
      advice: null,
    };
  }

  const tags = parseTags(records[0]);
  const items: CheckItem[] = [];
  const policyKey = inherited && tags.has("sp") ? "sp" : "p";
  const policy = (tags.get(policyKey) ?? "").toLowerCase();
  const rua = tags.get("rua") ?? "";
  const pctRaw = tags.get("pct");
  const pct = pctRaw === undefined ? 100 : Number(pctRaw);

  if (inherited) {
    items.push({
      status: "info",
      text: `${domain} has no DMARC record of its own, so receivers use the one on ${org}${policyKey === "sp" ? " and its sp= policy for subdomains" : ""}.`,
    });
  }

  const validPolicy = POLICIES.has(policy);
  if (!validPolicy) {
    items.push({
      status: "fail",
      text: `The record has no valid ${policyKey}= tag (none, quarantine or reject), so receivers may ignore it.`,
    });
  } else if (policy === "none") {
    items.push({
      status: "warn",
      text: `${policyKey}=none is monitoring only. It meets the Gmail and Yahoo minimum, but tells receivers to deliver mail that fails DMARC anyway.`,
    });
  } else if (policy === "quarantine") {
    items.push({ status: "pass", text: `${policyKey}=quarantine: mail that fails DMARC goes to spam.` });
  } else {
    items.push({ status: "pass", text: `${policyKey}=reject: mail that fails DMARC is refused. The strongest setting.` });
  }

  const sp = (tags.get("sp") ?? "").toLowerCase();
  if (!inherited && sp === "none" && (policy === "quarantine" || policy === "reject")) {
    items.push({
      status: "warn",
      text: "sp=none leaves your subdomains unprotected, so anyone can fake mail from something like billing.yourdomain.",
    });
  }

  if (rua) {
    items.push({ status: "pass", text: `Aggregate reports go to ${rua}.` });
  } else {
    items.push({
      status: "warn",
      text: "No rua= address, so you never see the reports that show who is sending email as this domain.",
    });
  }

  if (Number.isFinite(pct) && pct < 100) {
    items.push({
      status: "warn",
      text: `pct=${pct} applies the policy to only ${pct}% of the mail that fails. The rest is delivered as if there were no policy.`,
    });
  }

  if ((tags.get("adkim") ?? "").toLowerCase() === "s" || (tags.get("aspf") ?? "").toLowerCase() === "s") {
    items.push({
      status: "info",
      text: "Strict alignment is on: the SPF or DKIM domain must match the From domain exactly, not just share its parent domain.",
    });
  }

  // One fix at a time, in the order that is safe to apply.
  let fix: RecordFix | null = null;
  const next = new Map(tags);
  const fixAt = (label: string, note?: string): RecordFix => ({
    label,
    type: "TXT",
    name: recordName,
    host: hostFor(recordName, org),
    value: buildDmarc(next),
    note,
  });
  if (!validPolicy) {
    next.set(policyKey, "none");
    if (!rua) next.set("rua", reportAddress);
    fix = fixAt("Replace it with a valid record");
  } else if (!rua) {
    next.set("rua", reportAddress);
    fix = fixAt(
      "Add a report address",
      `Make sure dmarc-reports@${org} exists, or swap in an address you already read. Reports arrive daily as XML.`,
    );
  } else if (policy === "none") {
    next.set(policyKey, "quarantine");
    fix = fixAt(
      "Next step: quarantine",
      "Only make this change once your reports show every service that sends as you passing SPF or DKIM in alignment. Otherwise your own mail goes to spam.",
    );
  } else if (Number.isFinite(pct) && pct < 100) {
    next.delete("pct");
    fix = fixAt("Apply the policy to all mail");
  }

  const status = worst(items);
  return {
    ...base,
    status,
    ok: validPolicy,
    headline:
      status === "fail"
        ? "DMARC record found, but receivers can't use it."
        : policy === "none"
          ? "DMARC is in monitoring mode."
          : status === "warn"
            ? "DMARC is enforced, with one gap."
            : "DMARC is enforced.",
    found,
    items,
    fix,
    advice: null,
  };
}

/** The effective DMARC policy, for the bulk sender checklist. */
export function dmarcPolicy(check: DnsCheck): string | null {
  if (!check.found.length) return null;
  const tags = parseTags(check.found[0].value);
  return (tags.get("p") ?? "").toLowerCase() || null;
}

/* ------------------------------------------------------------------- DKIM */

export type DkimProbe = { selector: string; state: LookupState; records: string[] };

/** A rough key size from the base64 public key, or null when it can't be told. */
function approxRsaBits(p: string): number | null {
  const bytes = Math.floor((p.replace(/\s/g, "").length * 3) / 4);
  if (bytes < 60) return null;
  const estimate = (bytes - 36) * 8;
  const sizes = [512, 768, 1024, 1536, 2048, 3072, 4096];
  return sizes.reduce((best, size) =>
    Math.abs(size - estimate) < Math.abs(best - estimate) ? size : best,
  );
}

export function analyzeDkim({
  domain,
  probes,
  userSelector,
}: {
  domain: string;
  probes: DkimProbe[];
  userSelector: string | null;
}): DnsCheck {
  const base = { key: "dkim" as const, title: "DKIM" };
  const items: CheckItem[] = [];
  const found: { name: string; value: string }[] = [];
  let valid = 0;

  for (const probe of probes) {
    const keys = probe.records.filter((r) => /v\s*=\s*dkim1/i.test(r) || /(^|;)\s*p\s*=/i.test(r));
    if (!keys.length) continue;
    const name = `${probe.selector}._domainkey.${domain}`;
    const record = keys[0];
    found.push({ name, value: record });
    const tags = parseTags(record);
    const p = tags.get("p") ?? "";
    const kind = (tags.get("k") ?? "rsa").toLowerCase();
    if (!p) {
      items.push({
        status: "fail",
        text: `Selector ${probe.selector}: the key is empty (p=), which means it was revoked. Mail signed with it fails DKIM.`,
      });
      continue;
    }
    const bits = kind === "rsa" ? approxRsaBits(p) : null;
    if (bits !== null && bits < 1024) {
      items.push({
        status: "warn",
        text: `Selector ${probe.selector}: the key looks like ${bits} bits. Gmail wants at least 1,024, and 2,048 is the norm.`,
      });
    } else {
      items.push({
        status: "pass",
        text: `Selector ${probe.selector}: key found${bits ? ` (about ${bits}-bit RSA)` : kind === "ed25519" ? " (Ed25519)" : ""}.`,
      });
    }
    valid++;
  }

  const userProbe = userSelector ? probes.find((p) => p.selector === userSelector) : undefined;
  if (userProbe && !found.some((f) => f.name.startsWith(`${userSelector}._domainkey.`))) {
    items.unshift({
      status: userProbe.state === "error" ? "warn" : "fail",
      text:
        userProbe.state === "error"
          ? `${userSelector}._domainkey.${domain} didn't answer in time. Try again.`
          : `No DKIM key at ${userSelector}._domainkey.${domain}. Check the selector against your provider's DNS settings.`,
    });
  }

  const advice =
    "Your sending provider creates the DKIM key, not you. Find the record it gives you (a TXT or CNAME at something._domainkey) in its domain settings and copy it into DNS exactly. Amazon SES, and day3 on top of it, use three CNAME records with random selectors. To find the selector a sent email used, open its headers and look for s= in the DKIM-Signature line.";

  if (!found.length) {
    const allErrored = probes.every((p) => p.state === "error");
    if (allErrored) {
      return {
        ...base,
        status: "warn",
        ok: false,
        headline: "We couldn't read the DKIM records. DNS didn't answer in time, so try again.",
        found,
        items,
        fix: null,
        advice: null,
      };
    }
    if (!userSelector) {
      items.push({
        status: "warn",
        text: `No key on the ${probes.length} common selectors we tried. That doesn't prove DKIM is missing, because many providers use a selector of their own. Enter yours above to check it.`,
      });
    }
    return {
      ...base,
      status: userSelector ? "fail" : "warn",
      ok: false,
      headline: userSelector ? "No DKIM key on that selector." : "No DKIM key found on common selectors.",
      found,
      items,
      fix: null,
      advice,
    };
  }

  const status = worst(items);
  return {
    ...base,
    status,
    ok: valid > 0,
    headline:
      status === "pass"
        ? `DKIM key found on ${found.length === 1 ? "1 selector" : `${found.length} selectors`}.`
        : "DKIM key found, but needs attention.",
    found,
    items,
    fix: null,
    advice: status === "pass" ? null : advice,
  };
}

/* --------------------------------------------------------------------- MX */

export function analyzeMx({
  domain,
  state,
  records,
}: {
  domain: string;
  state: LookupState;
  records: { exchange: string; priority: number }[];
}): DnsCheck {
  const base = { key: "mx" as const, title: "MX" };
  const sorted = [...records].sort((a, b) => a.priority - b.priority);
  const found = sorted.map((r) => ({ name: domain, value: `${r.priority} ${r.exchange || "."}` }));

  if (state === "error") {
    return {
      ...base,
      status: "warn",
      ok: false,
      headline: "We couldn't read the MX records. DNS didn't answer in time, so try again.",
      found,
      items: [],
      fix: null,
      advice: null,
    };
  }

  if (!sorted.length) {
    return {
      ...base,
      status: "warn",
      ok: false,
      headline: "No MX record, so this domain can't receive email.",
      found,
      items: [
        {
          status: "warn",
          text: "Replies and bounce reports to this domain have nowhere to go, and some receivers distrust a From domain that can't receive mail. Fine for a sending-only subdomain; worth fixing on the domain people reply to.",
        },
      ],
      fix: null,
      advice: null,
    };
  }

  if (sorted.length === 1 && (sorted[0].exchange === "" || sorted[0].exchange === ".")) {
    return {
      ...base,
      status: "warn",
      ok: false,
      headline: "A null MX record: this domain says it accepts no email.",
      found,
      items: [
        {
          status: "warn",
          text: "That is deliberate on a domain that never receives mail. On a domain you send from, replies will bounce.",
        },
      ],
      fix: null,
      advice: null,
    };
  }

  return {
    ...base,
    status: "pass",
    ok: true,
    headline: `Receives email through ${sorted[0].exchange}${sorted.length > 1 ? ` and ${sorted.length - 1} more` : ""}.`,
    found,
    items: [],
    fix: null,
    advice: null,
  };
}

/* ------------------------------------------------------ Bulk sender rules */

/**
 * Gmail's and Yahoo's sender requirements, in force since February 2024, read
 * against what DNS can show. Alignment and the complaint rate can't be seen
 * from DNS, and the checklist says so rather than guessing.
 */
export function bulkRequirements(spf: DnsCheck, dkim: DnsCheck, dmarc: DnsCheck): BulkRequirement[] {
  const policy = dmarcPolicy(dmarc);
  const dkimUnknown = !dkim.ok && dkim.status === "warn";

  return [
    {
      status: spf.ok || dkim.ok ? "pass" : dkimUnknown ? "warn" : "fail",
      text: "SPF or DKIM (every sender)",
      detail: "Anyone sending to Gmail or Yahoo needs at least one of the two on the sending domain.",
    },
    {
      status: spf.ok && dkim.ok ? "pass" : spf.ok && dkimUnknown ? "warn" : "fail",
      text: "SPF and DKIM (bulk senders)",
      detail: dkimUnknown
        ? "Both are required from 5,000 emails a day to Gmail. We couldn't find DKIM on common selectors; enter yours to confirm it."
        : "Both are required once you send 5,000 or more emails a day to Gmail addresses.",
    },
    {
      status: dmarc.ok ? "pass" : "fail",
      text: "DMARC, at least p=none (bulk senders)",
      detail: dmarc.ok
        ? `Found, with p=${policy ?? "none"}. p=none is enough to meet the rule.`
        : "Required from bulk senders. p=none is enough to meet the rule.",
    },
    {
      status: "info",
      text: "From domain aligned with SPF or DKIM (bulk senders)",
      detail:
        "The domain in your From address must match the domain your provider signs DKIM with, or the one SPF checks. DNS alone can't show this: open the headers of an email you sent and look for dkim=pass with header.d= set to your domain.",
    },
    {
      status: "info",
      text: "One-click unsubscribe and a spam rate under 0.3% (bulk senders)",
      detail:
        "Marketing mail needs a List-Unsubscribe header that works in one click, and complaints must stay under 0.3% in Google Postmaster Tools. Neither lives in DNS.",
    },
  ];
}
