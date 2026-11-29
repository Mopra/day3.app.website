"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/marketing/container";
import { cn } from "@/lib/utils";

/**
 * "Embed this calculator" on each calculator page: the iframe snippet, ready to
 * copy. The snippet itself is built server-side by `embedSnippet` in
 * calculator-pages.ts and passed in as a string, so it has one source.
 */
export function EmbedCalculatorSection({
  tool,
  snippet,
  className,
}: {
  tool: string;
  snippet: string;
  className?: string;
}) {
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(t);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
    } catch {
      // Clipboard can be blocked; the snippet stays selectable below.
    }
  }

  return (
    <section className={cn("border-t border-border", className)}>
      <Container className="py-12 sm:py-16">
        <div className="mx-auto max-w-3xl">
          <h2 className="font-display text-2xl text-foreground sm:text-3xl">
            Embed this calculator
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Writing about {tool} pricing? Put the calculator on your own page.
            It stays current: when we recheck {tool}&apos;s prices, your copy
            updates with them, check date included. Paste this where you want it.
          </p>
          <div className="mt-5 overflow-hidden rounded-xl border border-border bg-card">
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2">
              <span className="text-xs font-medium text-muted-foreground">HTML</span>
              <Button variant="outline" size="sm" onClick={copy} aria-live="polite">
                {copied ? (
                  <>
                    <Check className="size-4" aria-hidden />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="size-4" aria-hidden />
                    Copy
                  </>
                )}
              </Button>
            </div>
            <pre className="overflow-x-auto p-4 text-xs leading-relaxed text-foreground">
              <code>{snippet}</code>
            </pre>
          </div>
        </div>
      </Container>
    </section>
  );
}
