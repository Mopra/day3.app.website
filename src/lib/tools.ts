import { siteUrl } from "@/lib/seo";

/**
 * The free tools under /tools. One record per tool, read by the hub, the
 * sitemap, llms.txt and the link mesh, so a tool is described the same way
 * everywhere it is linked from.
 */

export type ToolPage = {
  key: "dmarc-checker" | "subject-line-checker";
  path: string;
  /** The tool's name, as the hub and the breadcrumb show it. */
  name: string;
  linkLabel: string;
  linkDescription: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  /** Last substantive change, for the sitemap. */
  updated: string;
};

export const TOOLS_HUB_PATH = "/tools";
export const TOOLS_UPDATED = "2026-11-29";

export const toolPages: ToolPage[] = [
  {
    key: "dmarc-checker",
    path: "/tools/dmarc-checker",
    name: "SPF, DKIM and DMARC checker",
    linkLabel: "SPF, DKIM and DMARC checker",
    linkDescription:
      "Enter a domain and see its SPF, DKIM, DMARC and MX records, what is wrong with them in plain words, and the exact record to add.",
    metaTitle: "SPF, DKIM and DMARC checker: free, with the fix",
    metaDescription:
      "Check a domain's SPF, DKIM and DMARC records in one go. Plain-language results, the SPF lookup count, Gmail and Yahoo bulk sender rules, and the exact DNS record to add.",
    keywords: [
      "dmarc checker",
      "spf checker",
      "dkim checker",
      "check dmarc record",
      "spf record check",
      "spf too many dns lookups",
      "gmail yahoo bulk sender requirements check",
    ],
    updated: "2026-11-29",
  },
  {
    key: "subject-line-checker",
    path: "/tools/subject-line-checker",
    name: "Email subject line checker",
    linkLabel: "Email subject line checker",
    linkDescription:
      "Length, where phones and desktops cut it off, preview text, capitals, punctuation, emoji and spam-trigger phrases, with a plain verdict on each.",
    metaTitle: "Email subject line checker: length, preview, spam words",
    metaDescription:
      "Check an email subject line before you send: character count, mobile and desktop truncation, preview text, ALL CAPS, !!!, emoji and spam-trigger phrases. Free, runs in your browser.",
    keywords: [
      "email subject line checker",
      "subject line tester",
      "subject line length checker",
      "email subject line spam checker",
      "spam trigger words subject line",
      "preheader preview",
    ],
    updated: "2026-11-29",
  },
];

export function getToolPage(key: ToolPage["key"]): ToolPage {
  const page = toolPages.find((t) => t.key === key);
  if (!page) throw new Error(`Unknown tool: ${key}`);
  return page;
}

/**
 * A free in-browser tool as a WebApplication. Free to use, which is what the
 * zero-price Offer says; day3's own plans live on /pricing.
 */
export function toolSchema(tool: ToolPage) {
  const url = new URL(tool.path, siteUrl).toString();
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "@id": `${url}#tool`,
    name: tool.name,
    description: tool.metaDescription,
    url,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript.",
    isAccessibleForFree: true,
    inLanguage: "en",
    dateModified: tool.updated,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    publisher: { "@id": `${siteUrl}/#organization` },
    isPartOf: { "@id": `${siteUrl}/#website` },
  };
}
