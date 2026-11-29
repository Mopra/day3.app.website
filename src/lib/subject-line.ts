/**
 * The rules behind /tools/subject-line-checker. Pure functions, run in the
 * browser as the reader types; nothing is sent anywhere.
 *
 * The phrase lists start from the deterministic content review day3 runs on
 * every send (the app's src/services/risk.ts), copied rather than imported
 * because the two live in separate repos. They are narrowed to what can
 * appear in a subject line and widened with the classic subject-line triggers.
 * Each verdict says what the rule is and why, never a made-up score.
 */

export type SubjectStatus = "pass" | "warn" | "fail" | "info";

export type SubjectCheck = {
  key: string;
  title: string;
  status: SubjectStatus;
  verdict: string;
};

export type PhraseHit = {
  key: string;
  label: string;
  status: "warn" | "fail";
  matches: string[];
  fix: string;
};

export type SubjectAnalysis = {
  chars: number;
  words: number;
  checks: SubjectCheck[];
  phrases: PhraseHit[];
  overall: { status: "pass" | "warn" | "fail"; text: string };
};

/** Roughly where a phone's inbox list cuts a subject off (35 to 40 characters). */
export const MOBILE_SUBJECT_CHARS = 38;
/** Roughly where a desktop inbox cuts a subject off. */
export const DESKTOP_SUBJECT_CHARS = 60;
/** Roughly how much preview text a phone shows under the subject. */
export const MOBILE_PREVIEW_CHARS = 90;

export const SUBJECT_CHECKER_UPDATED = "2026-11-29";

/** Short all-caps words that are names, not shouting. */
const ACRONYMS = new Set([
  "API", "SDK", "FAQ", "GDPR", "HTML", "CSS", "JSON", "HTTP", "HTTPS", "URL",
  "DNS", "SPF", "DKIM", "DMARC", "SMTP", "NASA", "USA", "CEO", "CTO", "SEO",
  "SAAS", "IPO", "UTC", "CEST", "AWS", "MCP", "RSVP", "ASAP", "NYSE", "ISBN",
  "IEEE", "UEFA", "FIFA", "NATO", "UNESCO", "COVID",
]);

type PhraseGroup = {
  key: string;
  label: string;
  status: "warn" | "fail";
  fix: string;
  phrases: string[];
};

const PHRASE_GROUPS: PhraseGroup[] = [
  {
    key: "prohibited",
    label: "Crypto, gambling or adult offer",
    status: "fail",
    fix: "Most email providers, day3 included, refuse to carry crypto promotions, gambling and adult content, and inbox filters treat them harshly everywhere.",
    phrases: [
      "token sale", "initial coin offering", "crypto investment", "crypto trading",
      "crypto giveaway", "crypto airdrop", "buy crypto", "invest in crypto",
      "crypto presale", "casino", "sports betting", "online betting",
      "place your bets", "online poker", "slot machine", "online slots",
      "sportsbook", "adult content", "escort service",
    ],
  },
  {
    key: "financial",
    label: "Get-rich claim",
    status: "fail",
    fix: "Remove claims like “guaranteed returns” or “double your money”. They are a strong spam signal and can't be backed up.",
    phrases: [
      "guaranteed returns", "double your money", "risk-free investment",
      "passive income guaranteed", "get rich quick", "make money fast",
      "earn extra cash", "earn money from home", "financial freedom",
    ],
  },
  {
    key: "account",
    label: "Account warning or verification wording",
    status: "warn",
    fix: "Threat-of-loss and verify-your-account wording is the core of most phishing, so filters weigh it heavily. In a real signup or billing email from your own domain it is fine; in a newsletter, rewrite it.",
    phrases: [
      "verify your account immediately", "your account will be suspended",
      "confirm your password", "verify your account", "confirm your account",
      "verify your identity", "confirm your billing", "confirm your payment",
      "update your payment details", "unusual activity on your account",
      "your account has been limited", "account suspended", "final notice",
    ],
  },
  {
    key: "urgency",
    label: "Pressure and urgency",
    status: "warn",
    fix: "Tone down the urgency. Pressure language is a classic spam-filter trigger. One honest deadline is fine; stacked urgency is not.",
    phrases: [
      "act now", "limited time only", "limited time", "expires tonight",
      "last chance", "urgent action required", "urgent", "hurry",
      "don't miss out", "ends tonight", "final hours", "only hours left",
      "before it's too late", "while supplies last",
    ],
  },
  {
    key: "prize",
    label: "Prize or giveaway wording",
    status: "warn",
    fix: "Prize wording is what spam looks like. If there really is a prize or a gift, say plainly what it is.",
    phrases: [
      "you've won", "you have won", "you're a winner", "winner",
      "congratulations", "claim your prize", "claim your reward", "cash prize",
      "free gift", "100% free", "free money", "free cash",
    ],
  },
  {
    key: "hard-sell",
    label: "Hard-sell phrasing",
    status: "warn",
    fix: "Phrases like these come straight from bulk ad mail. Say what the email is about instead.",
    phrases: [
      "click here", "click below", "buy now", "order now", "best price",
      "lowest price", "special promotion", "no obligation", "100% guaranteed",
      "once in a lifetime", "risk-free", "no cost", "amazing deal",
      "dear friend", "as seen on",
    ],
  },
  {
    key: "cold",
    label: "Cold outreach phrasing",
    status: "warn",
    fix: "Rewrite cold-outreach phrasing like “I came across your…”. Mail that reads as cold outreach gets marked as spam, which hurts every send after it.",
    phrases: [
      "quick question", "i came across your", "found your email",
      "reaching out cold", "we've never met", "touching base",
    ],
  },
];

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const phraseMatchers = PHRASE_GROUPS.map((group) => ({
  group,
  tests: group.phrases.map((phrase) => ({
    phrase,
    re: new RegExp(`(^|[^a-z0-9])${escapeRegex(phrase)}($|[^a-z0-9])`),
  })),
}));

/** Lowercased, with curly quotes straightened so "don’t" matches "don't". */
function normalizeForMatch(s: string): string {
  return s.toLowerCase().replace(/[‘’ʼ]/g, "'");
}

export function findPhrases(text: string): PhraseHit[] {
  const lowered = normalizeForMatch(text);
  const hits: PhraseHit[] = [];
  for (const { group, tests } of phraseMatchers) {
    const matches = tests.filter((t) => t.re.test(lowered)).map((t) => t.phrase);
    // "limited time only" also contains "limited time": report the longer one.
    const distinct = matches.filter(
      (m) => !matches.some((other) => other !== m && other.includes(m)),
    );
    if (distinct.length) {
      hits.push({ key: group.key, label: group.label, status: group.status, matches: distinct, fix: group.fix });
    }
  }
  return hits;
}

/** Characters as a reader counts them: code points, so an emoji is one. */
export function charCount(s: string): number {
  return Array.from(s).length;
}

export function truncate(s: string, max: number): { text: string; cut: boolean } {
  const chars = Array.from(s);
  if (chars.length <= max) return { text: s, cut: false };
  return { text: `${chars.slice(0, max).join("").trimEnd()}…`, cut: true };
}

export function countEmoji(s: string): number {
  const pictographic = /\p{Extended_Pictographic}/u;
  if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
    let n = 0;
    for (const { segment } of new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)) {
      if (pictographic.test(segment)) n++;
    }
    return n;
  }
  return (s.match(/\p{Extended_Pictographic}/gu) ?? []).length;
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function analyzeSubject(subjectRaw: string, previewRaw: string): SubjectAnalysis | null {
  const subject = subjectRaw.trim();
  const preview = previewRaw.trim();
  if (!subject) return null;

  const chars = charCount(subject);
  const words = subject.split(/\s+/).filter(Boolean).length;
  const checks: SubjectCheck[] = [];

  // Length and truncation.
  if (chars <= MOBILE_SUBJECT_CHARS) {
    checks.push({
      key: "length",
      title: "Length",
      status: "pass",
      verdict: `${plural(chars, "character", "characters")}, ${plural(words, "word", "words")}. Fits on a phone without being cut off.`,
    });
  } else if (chars <= DESKTOP_SUBJECT_CHARS) {
    checks.push({
      key: "length",
      title: "Length",
      status: "warn",
      verdict: `${plural(chars, "character", "characters")}, ${plural(words, "word", "words")}. Phones cut subjects off at about 35 to 40 characters, so the end of this one won't show there. Put the words that matter first.`,
    });
  } else {
    checks.push({
      key: "length",
      title: "Length",
      status: "warn",
      verdict: `${plural(chars, "character", "characters")}, ${plural(words, "word", "words")}. Cut off on phones and in most desktop inboxes too, which show about 60. Shorten it, or lead with what matters.`,
    });
  }

  // Honest subject: the one subject-only rule in day3's own review.
  if (/^(re|fwd|fw)\s*:/i.test(subject)) {
    checks.push({
      key: "reply-bait",
      title: "Re: or Fwd:",
      status: "fail",
      verdict: "Remove the “Re:” or “Fwd:”. Pretending to be a reply misleads recipients, and deceptive subject lines are against anti-spam law, CAN-SPAM included.",
    });
  }

  // Capitals.
  const letters = subject.match(/\p{L}/gu) ?? [];
  const upper = subject.match(/\p{Lu}/gu) ?? [];
  const shouted = (subject.match(/\b[A-Z]{4,}\b/g) ?? []).filter((w) => !ACRONYMS.has(w));
  if (letters.length >= 8 && upper.length / letters.length > 0.6) {
    checks.push({
      key: "caps",
      title: "Capitals",
      status: "fail",
      verdict: "Mostly capitals. It reads as shouting, and spam filters score all-caps subjects down.",
    });
  } else if (shouted.length >= 2) {
    checks.push({
      key: "caps",
      title: "Capitals",
      status: "warn",
      verdict: `${shouted.length} words in capitals (${shouted.join(", ")}). One shouted word is common; several reads as spam.`,
    });
  } else if (shouted.length === 1) {
    checks.push({
      key: "caps",
      title: "Capitals",
      status: "info",
      verdict: `One word in capitals (${shouted[0]}). Fine once; don't stack them.`,
    });
  } else {
    checks.push({ key: "caps", title: "Capitals", status: "pass", verdict: "No shouting in capitals." });
  }

  // Punctuation.
  const exclamations = (subject.match(/!/g) ?? []).length;
  const repeated = /[!?]{2,}/.test(subject);
  const money = /[$€£]{2,}/.test(subject);
  if (repeated || money || exclamations >= 3) {
    const what = [repeated ? "repeated !! or ?!" : "", money ? "$$$" : "", !repeated && exclamations >= 3 ? `${exclamations} exclamation marks` : ""]
      .filter(Boolean)
      .join(" and ");
    checks.push({
      key: "punctuation",
      title: "Punctuation",
      status: "fail",
      verdict: `Has ${what}. That is one of the oldest spam signals there is. Use one mark at most.`,
    });
  } else if (exclamations === 2) {
    checks.push({
      key: "punctuation",
      title: "Punctuation",
      status: "warn",
      verdict: "Two exclamation marks. One is plenty; two starts to read as a sales pitch.",
    });
  } else {
    checks.push({
      key: "punctuation",
      title: "Punctuation",
      status: "pass",
      verdict: exclamations === 1 ? "One exclamation mark. That's fine." : "No shouting punctuation.",
    });
  }

  // Emoji.
  const emoji = countEmoji(subject);
  checks.push(
    emoji === 0
      ? { key: "emoji", title: "Emoji", status: "pass", verdict: "No emoji." }
      : emoji === 1
        ? { key: "emoji", title: "Emoji", status: "pass", verdict: "One emoji. Fine, and it can help a subject stand out in a busy inbox." }
        : {
            key: "emoji",
            title: "Emoji",
            status: "warn",
            verdict: `${emoji} emoji. More than one reads as promotional, and some email clients show them as empty boxes. Keep one, or none.`,
          },
  );

  // Preview text.
  const subjectLower = subject.toLowerCase();
  const previewLower = preview.toLowerCase();
  if (!preview) {
    checks.push({
      key: "preview",
      title: "Preview text",
      status: "warn",
      verdict: "None set. The inbox fills the space with the first words of your email instead, often “View in browser” or an image's alt text.",
    });
  } else if (previewLower === subjectLower || previewLower.startsWith(subjectLower)) {
    checks.push({
      key: "preview",
      title: "Preview text",
      status: "warn",
      verdict: "It repeats the subject. Use the line to give a second reason to open.",
    });
  } else if (charCount(preview) < 40) {
    checks.push({
      key: "preview",
      title: "Preview text",
      status: "info",
      verdict: `${plural(charCount(preview), "character", "characters")}. Short: the inbox may fill the rest of the line with the start of your email.`,
    });
  } else if (charCount(preview) > 140) {
    checks.push({
      key: "preview",
      title: "Preview text",
      status: "info",
      verdict: `${plural(charCount(preview), "character", "characters")}. Inboxes show roughly 40 to 140, so the end will be cut. Make sure the start carries it.`,
    });
  } else {
    checks.push({
      key: "preview",
      title: "Preview text",
      status: "pass",
      verdict: `${plural(charCount(preview), "character", "characters")}, and it adds something the subject doesn't.`,
    });
  }

  const phrases = findPhrases(`${subject}\n${preview}`);

  const statuses = [...checks.map((c) => c.status), ...phrases.map((p) => p.status)];
  const fails = statuses.filter((s) => s === "fail").length;
  const warns = statuses.filter((s) => s === "warn").length;
  const overall: SubjectAnalysis["overall"] =
    fails > 0
      ? { status: "fail", text: `Fix before sending: ${plural(fails, "problem", "problems")}${warns ? `, plus ${plural(warns, "thing", "things")} worth a look` : ""}.` }
      : warns > 0
        ? { status: "warn", text: `Nothing that will sink it, but ${plural(warns, "thing is", "things are")} worth a second look.` }
        : { status: "pass", text: "Good to send. Nothing here that filters or readers would hold against it." };

  return { chars, words, checks, phrases, overall };
}
