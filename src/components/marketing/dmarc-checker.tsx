"use client";

import * as React from "react";
import { ArrowRight, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { StatusIcon, StatusPill } from "@/components/marketing/tool-status";
import {
  normalizeDomain,
  type DnsCheck,
  type DnsCheckError,
  type DnsCheckResult,
  type RecordFix,
} from "@/lib/dns-check";
import { cn } from "@/lib/utils";

/**
 * The interactive half of /tools/dmarc-checker.
 *
 * The browser validates the domain with the same function the server uses, then
 * asks /api/tools/dns-check. The domain goes into the page URL (?domain=) so a
 * result can be shared as a link, and a shared link runs the check on arrival.
 */

type State =
  | { kind: "idle" }
  | { kind: "loading"; domain: string }
  | { kind: "error"; message: string }
  | { kind: "done"; result: DnsCheckResult };

const inputClass =
  "h-12 w-full rounded-md border border-input bg-card px-4 text-base text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = React.useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1600);
        } catch {
          // Clipboard blocked: the value is on screen to select by hand.
        }
      }}
      className="shrink-0 rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function FixBlock({ fix }: { fix: RecordFix }) {
  return (
    <div className="mt-5 rounded-lg border border-caramel/40 bg-[color-mix(in_srgb,var(--caramel)_6%,transparent)] p-4">
      <p className="text-sm font-medium text-foreground">{fix.label}</p>
      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-[5rem_1fr]">
        <dt className="text-muted-foreground">Type</dt>
        <dd className="font-mono text-foreground">{fix.type}</dd>
        <dt className="text-muted-foreground">Host</dt>
        <dd className="flex items-start justify-between gap-3">
          <span className="break-all font-mono text-foreground">
            {fix.host}
            {fix.host !== fix.name ? (
              <span className="block text-xs text-muted-foreground">({fix.name})</span>
            ) : null}
          </span>
          <CopyButton value={fix.host} />
        </dd>
        <dt className="text-muted-foreground">Value</dt>
        <dd className="flex items-start justify-between gap-3">
          <code className="break-all font-mono text-foreground">{fix.value}</code>
          <CopyButton value={fix.value} />
        </dd>
      </dl>
      {fix.note ? (
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{fix.note}</p>
      ) : null}
    </div>
  );
}

function CheckCard({ check }: { check: DnsCheck }) {
  return (
    <section
      aria-labelledby={`check-${check.key}`}
      className="rounded-xl border border-border bg-card p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id={`check-${check.key}`} className="font-display text-2xl text-foreground">
          {check.title}
        </h3>
        <StatusPill status={check.status} />
      </div>
      <p className="mt-2 font-medium text-foreground">{check.headline}</p>

      {check.found.length ? (
        <div className="mt-4 space-y-2">
          {check.found.map((record, i) => (
            <div
              key={`${record.name}-${i}`}
              className="rounded-md border border-border bg-background/60 px-3 py-2"
            >
              <p className="text-xs text-muted-foreground">{record.name}</p>
              <code className="mt-0.5 block break-all font-mono text-xs text-foreground">
                {record.value}
              </code>
            </div>
          ))}
        </div>
      ) : null}

      {check.items.length ? (
        <ul className="mt-4 space-y-2.5">
          {check.items.map((item) => (
            <li key={item.text} className="flex gap-3 text-sm leading-relaxed text-muted-foreground">
              <StatusIcon status={item.status} className="mt-0.5 size-5" />
              <span>{item.text}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {check.fix ? <FixBlock fix={check.fix} /> : null}

      {check.advice ? (
        <p className="mt-4 rounded-lg bg-secondary/40 p-4 text-sm leading-relaxed text-muted-foreground">
          {check.advice}
        </p>
      ) : null}
    </section>
  );
}

function Results({ result }: { result: DnsCheckResult }) {
  const fails = result.checks.filter((c) => c.status === "fail").length;
  const warns = result.checks.filter((c) => c.status === "warn").length;
  const verdict =
    fails > 0
      ? `${fails} ${fails === 1 ? "check fails" : "checks fail"}. Start with the fixes below.`
      : warns > 0
        ? `Nothing is broken, but ${warns === 1 ? "one check needs" : `${warns} checks need`} a look.`
        : "Everything DNS can show is in order.";

  return (
    <div className="mt-10 space-y-6" aria-live="polite">
      <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <p className="text-sm text-muted-foreground">
          Results for <span className="font-medium text-foreground">{result.domain}</span>
        </p>
        <p className="mt-1 font-display text-2xl text-foreground sm:text-3xl">{verdict}</p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {result.checks.map((check) => (
            <li key={check.key}>
              <a href={`#check-${check.key}`} className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <StatusPill status={check.status} label={`${check.title}: ${check.status === "pass" ? "pass" : check.status === "warn" ? "check" : "fail"}`} />
              </a>
            </li>
          ))}
        </ul>
      </div>

      {result.checks.map((check) => (
        <CheckCard key={check.key} check={check} />
      ))}

      <section
        aria-labelledby="bulk-rules"
        className="rounded-xl border border-border bg-card p-5 sm:p-6"
      >
        <h3 id="bulk-rules" className="font-display text-2xl text-foreground">
          Gmail and Yahoo sender rules
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          In force since February 2024. &ldquo;Bulk&rdquo; means 5,000 or more
          emails a day to Gmail addresses.
        </p>
        <ul className="mt-4 space-y-3">
          {result.bulk.map((rule) => (
            <li key={rule.text} className="flex gap-3">
              <StatusIcon status={rule.status} className="mt-0.5" />
              <span>
                <span className="block text-sm font-medium text-foreground">{rule.text}</span>
                <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">
                  {rule.detail}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Checked {new Date(result.checkedAt).toUTCString()}. DKIM selectors tried:{" "}
        {result.selectorsTried.join(", ")}. DNS changes can take up to an hour to
        show; results are cached for five minutes.
      </p>
    </div>
  );
}

export function DmarcChecker() {
  const [domain, setDomain] = React.useState("");
  const [selector, setSelector] = React.useState("");
  const [showSelector, setShowSelector] = React.useState(false);
  const [state, setState] = React.useState<State>({ kind: "idle" });
  const request = React.useRef(0);

  const run = React.useCallback(async (rawDomain: string, rawSelector: string) => {
    const parsed = normalizeDomain(rawDomain);
    if (!parsed.ok) {
      setState({ kind: "error", message: parsed.error });
      return;
    }
    const id = ++request.current;
    setState({ kind: "loading", domain: parsed.domain });

    const params = new URLSearchParams({ domain: parsed.domain });
    const sel = rawSelector.trim();
    if (sel) params.set("selector", sel);

    try {
      window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`);
    } catch {
      // A sandboxed frame can refuse this; the check still runs.
    }

    try {
      const res = await fetch(`/api/tools/dns-check?${params.toString()}`);
      const body = (await res.json()) as DnsCheckResult | DnsCheckError;
      if (id !== request.current) return;
      if ("error" in body) setState({ kind: "error", message: body.error });
      else setState({ kind: "done", result: body });
    } catch {
      if (id !== request.current) return;
      setState({ kind: "error", message: "The check didn't go through. Check your connection and try again." });
    }
  }, []);

  // A shared link (?domain=example.com) runs the check on arrival.
  // Deferred a tick so the state updates happen outside the effect body, and
  // cleared on unmount so Strict Mode's double run fires one request, not two.
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const d = params.get("domain");
    if (!d) return;
    const s = params.get("selector") ?? "";
    const t = window.setTimeout(() => {
      setDomain(d);
      if (s) {
        setSelector(s);
        setShowSelector(true);
      }
      void run(d, s);
    }, 0);
    return () => window.clearTimeout(t);
  }, [run]);

  const loading = state.kind === "loading";

  return (
    <div className="mx-auto max-w-3xl">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void run(domain, selector);
        }}
        className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6"
        noValidate
      >
        <label htmlFor="dns-domain" className="text-sm font-medium text-foreground">
          Domain you send email from
        </label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <input
            id="dns-domain"
            name="domain"
            type="text"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={253}
            placeholder="example.com"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            className={inputClass}
          />
          <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={loading}>
            {loading ? <Loader2 className="animate-spin" /> : null}
            {loading ? "Checking" : "Check domain"}
            {loading ? null : <ArrowRight />}
          </Button>
        </div>

        {showSelector ? (
          <div className="mt-4">
            <label htmlFor="dns-selector" className="text-sm font-medium text-foreground">
              DKIM selector <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <input
              id="dns-selector"
              name="selector"
              type="text"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={63}
              placeholder="s1"
              value={selector}
              onChange={(e) => setSelector(e.target.value)}
              className={cn(inputClass, "mt-2 sm:max-w-xs")}
            />
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              The s= value in the DKIM-Signature header of an email you sent. We
              also try the common ones.
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowSelector(true)}
            className="mt-3 rounded text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Add a DKIM selector
          </button>
        )}

        {state.kind === "error" ? (
          <p role="alert" className="mt-4 text-sm font-medium text-clay">
            {state.message}
          </p>
        ) : null}
        {state.kind === "loading" ? (
          <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
            Reading DNS for {state.domain}&hellip;
          </p>
        ) : null}
      </form>

      {state.kind === "done" ? <Results result={state.result} /> : null}
    </div>
  );
}
