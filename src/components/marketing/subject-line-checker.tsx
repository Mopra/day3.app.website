"use client";

import * as React from "react";

import { StatusIcon, StatusPill } from "@/components/marketing/tool-status";
import {
  DESKTOP_SUBJECT_CHARS,
  MOBILE_PREVIEW_CHARS,
  MOBILE_SUBJECT_CHARS,
  analyzeSubject,
  charCount,
  truncate,
} from "@/lib/subject-line";
import { cn } from "@/lib/utils";

/**
 * The interactive half of /tools/subject-line-checker. Everything runs in the
 * browser on every keystroke; nothing is sent to a server.
 */

const inputClass =
  "w-full rounded-md border border-input bg-card px-4 text-base text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Desktop inboxes run subject and preview into one line of about this many. */
const DESKTOP_LINE_CHARS = 100;

function Counter({ value, limit }: { value: number; limit: number }) {
  return (
    <span
      className={cn(
        "text-xs tabular-nums",
        value > limit ? "font-medium text-caramel" : "text-muted-foreground",
      )}
    >
      {value} / {limit}
    </span>
  );
}

function MobilePreview({ sender, subject, preview }: { sender: string; subject: string; preview: string }) {
  const s = truncate(subject, MOBILE_SUBJECT_CHARS);
  const p = truncate(preview, MOBILE_PREVIEW_CHARS);
  return (
    <figure className="w-full max-w-sm">
      <figcaption className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Phone, about {MOBILE_SUBJECT_CHARS} characters
      </figcaption>
      <div className="mt-2 rounded-2xl border border-border bg-background p-3 shadow-sm">
        <div className="rounded-lg bg-card px-3 py-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate text-sm font-semibold text-foreground">{sender}</span>
            <span className="shrink-0 text-xs text-muted-foreground">9:41</span>
          </div>
          <p className="mt-0.5 text-sm font-medium text-foreground">{s.text}</p>
          <p className="mt-0.5 text-sm leading-snug text-muted-foreground">
            {p.text || <span className="italic">The first words of your email show here.</span>}
          </p>
        </div>
      </div>
    </figure>
  );
}

function DesktopPreview({ sender, subject, preview }: { sender: string; subject: string; preview: string }) {
  const s = truncate(subject, DESKTOP_SUBJECT_CHARS);
  const room = Math.max(0, DESKTOP_LINE_CHARS - charCount(s.text));
  const p = room > 3 ? truncate(preview, room) : { text: "", cut: preview.length > 0 };
  return (
    <figure className="w-full">
      <figcaption className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Desktop, about {DESKTOP_SUBJECT_CHARS} characters
      </figcaption>
      <div className="mt-2 overflow-hidden rounded-xl border border-border bg-background shadow-sm">
        <div className="flex items-baseline gap-4 bg-card px-4 py-3 text-sm">
          <span className="w-28 shrink-0 truncate font-semibold text-foreground">{sender}</span>
          <span className="min-w-0 flex-1 break-words">
            <span className="font-medium text-foreground">{s.text}</span>
            {p.text ? <span className="ml-2 text-muted-foreground">{p.text}</span> : null}
          </span>
          <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">9:41 AM</span>
        </div>
      </div>
    </figure>
  );
}

export function SubjectLineChecker() {
  const [subject, setSubject] = React.useState("Our biggest update yet: automations are here");
  const [preview, setPreview] = React.useState(
    "Welcome emails, onboarding series and win-back flows, drawn on a canvas and billed by the send.",
  );
  const [sender, setSender] = React.useState("");

  const analysis = React.useMemo(() => analyzeSubject(subject, preview), [subject, preview]);
  const senderName = sender.trim() || "Your company";

  return (
    <div className="mx-auto max-w-4xl">
      <div className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="subject-line" className="text-sm font-medium text-foreground">
            Subject line
          </label>
          <Counter value={charCount(subject.trim())} limit={DESKTOP_SUBJECT_CHARS} />
        </div>
        <input
          id="subject-line"
          type="text"
          maxLength={300}
          autoComplete="off"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="What your email is about"
          className={cn(inputClass, "mt-2 h-12")}
        />

        <div className="mt-5 flex items-baseline justify-between gap-3">
          <label htmlFor="preview-text" className="text-sm font-medium text-foreground">
            Preview text <span className="font-normal text-muted-foreground">(preheader)</span>
          </label>
          <Counter value={charCount(preview.trim())} limit={140} />
        </div>
        <textarea
          id="preview-text"
          rows={2}
          maxLength={300}
          value={preview}
          onChange={(e) => setPreview(e.target.value)}
          placeholder="The line inboxes show after the subject"
          className={cn(inputClass, "mt-2 resize-y py-3 leading-relaxed")}
        />

        <label htmlFor="sender-name" className="mt-5 block text-sm font-medium text-foreground">
          From name <span className="font-normal text-muted-foreground">(optional, for the preview)</span>
        </label>
        <input
          id="sender-name"
          type="text"
          maxLength={60}
          autoComplete="off"
          value={sender}
          onChange={(e) => setSender(e.target.value)}
          placeholder="Your company"
          className={cn(inputClass, "mt-2 h-11 sm:max-w-xs")}
        />
      </div>

      {analysis ? (
        <div className="mt-10 space-y-6" aria-live="polite">
          <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
            <StatusPill
              status={analysis.overall.status}
              label={
                analysis.overall.status === "pass"
                  ? "Good to send"
                  : analysis.overall.status === "warn"
                    ? "Worth a look"
                    : "Fix first"
              }
            />
            <p className="mt-3 font-display text-2xl text-foreground sm:text-3xl">
              {analysis.overall.text}
            </p>
          </div>

          <div className="grid gap-6 rounded-xl border border-border bg-oat/30 p-5 sm:p-6 md:grid-cols-[minmax(0,20rem)_1fr]">
            <MobilePreview sender={senderName} subject={subject.trim()} preview={preview.trim()} />
            <DesktopPreview sender={senderName} subject={subject.trim()} preview={preview.trim()} />
          </div>

          <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
            <h3 className="font-display text-2xl text-foreground">The checks</h3>
            <ul className="mt-4 divide-y divide-border">
              {analysis.checks.map((check) => (
                <li key={check.key} className="flex gap-3 py-3.5">
                  <StatusIcon status={check.status} className="mt-0.5" />
                  <span>
                    <span className="block text-sm font-medium text-foreground">{check.title}</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">
                      {check.verdict}
                    </span>
                  </span>
                </li>
              ))}
              {analysis.phrases.length ? (
                analysis.phrases.map((hit) => (
                  <li key={hit.key} className="flex gap-3 py-3.5">
                    <StatusIcon status={hit.status} className="mt-0.5" />
                    <span>
                      <span className="block text-sm font-medium text-foreground">
                        {hit.label}:{" "}
                        <span className="font-normal">
                          {hit.matches.map((m) => `“${m}”`).join(", ")}
                        </span>
                      </span>
                      <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">
                        {hit.fix}
                      </span>
                    </span>
                  </li>
                ))
              ) : (
                <li className="flex gap-3 py-3.5">
                  <StatusIcon status="pass" className="mt-0.5" />
                  <span>
                    <span className="block text-sm font-medium text-foreground">Spam-trigger phrases</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">
                      None found in the subject or the preview text.
                    </span>
                  </span>
                </li>
              )}
            </ul>
          </div>
        </div>
      ) : (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Type a subject line to check it.
        </p>
      )}
    </div>
  );
}
