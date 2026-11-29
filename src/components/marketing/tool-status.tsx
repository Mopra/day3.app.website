import * as React from "react";
import { Check, Info, TriangleAlert, X } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * The pass / warn / fail markers shared by the free tools under /tools.
 *
 * Olive, caramel and clay rather than traffic-light green, amber and red: they
 * are the brand palette's own three, and every verdict also carries a word, so
 * nothing depends on telling the colours apart.
 */

export type ToolStatus = "pass" | "warn" | "fail" | "info";

const styles: Record<ToolStatus, string> = {
  pass: "bg-[color-mix(in_srgb,var(--olive)_16%,transparent)] text-olive",
  warn: "bg-[color-mix(in_srgb,var(--caramel)_16%,transparent)] text-caramel",
  fail: "bg-[color-mix(in_srgb,var(--clay)_16%,transparent)] text-clay",
  info: "bg-secondary/70 text-muted-foreground",
};

const labels: Record<ToolStatus, string> = {
  pass: "Pass",
  warn: "Check",
  fail: "Fail",
  info: "Note",
};

const icons: Record<ToolStatus, typeof Check> = {
  pass: Check,
  warn: TriangleAlert,
  fail: X,
  info: Info,
};

export function StatusIcon({ status, className }: { status: ToolStatus; className?: string }) {
  const Icon = icons[status];
  return (
    <span
      className={cn(
        "inline-flex size-6 shrink-0 items-center justify-center rounded-full",
        styles[status],
        className,
      )}
      aria-hidden
    >
      <Icon className="size-3.5" strokeWidth={2.5} />
    </span>
  );
}

export function StatusPill({
  status,
  label,
  className,
}: {
  status: ToolStatus;
  /** Overrides the default word ("Pass", "Check", "Fail", "Note"). */
  label?: string;
  className?: string;
}) {
  const Icon = icons[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        styles[status],
        className,
      )}
    >
      <Icon className="size-3.5" strokeWidth={2.5} aria-hidden />
      {label ?? labels[status]}
    </span>
  );
}
