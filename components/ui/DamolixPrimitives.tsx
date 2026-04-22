"use client";

import type { LucideIcon } from "lucide-react";
import { ArrowRight, Sparkles } from "lucide-react";
import type { ReactNode } from "react";

export function ShellSection({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="damolix-shell-section">
      <div>
        {eyebrow ? <p className="damolix-eyebrow">{eyebrow}</p> : null}
        <h2 className="damolix-section-title">{title}</h2>
        {description ? <p className="damolix-section-copy">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
    </div>
  );
}

export function SurfaceCard({
  children,
  tone = "default",
  className = "",
}: {
  children: ReactNode;
  tone?: "default" | "muted" | "spotlight" | "dark";
  className?: string;
}) {
  const toneClass =
    tone === "muted"
      ? "damolix-surface-muted"
      : tone === "spotlight"
        ? "damolix-surface-spotlight"
        : tone === "dark"
          ? "damolix-surface-dark"
          : "damolix-surface";

  return <section className={`${toneClass} ${className}`.trim()}>{children}</section>;
}

export function MetricTile({
  label,
  value,
  note,
  icon: Icon = Sparkles,
  accent = "sky",
}: {
  label: string;
  value: string | number;
  note?: string;
  icon?: LucideIcon;
  accent?: "sky" | "amber" | "mint" | "violet" | "slate";
}) {
  const accentClass =
    accent === "amber"
      ? "damolix-accent-amber"
      : accent === "mint"
        ? "damolix-accent-mint"
        : accent === "violet"
          ? "damolix-accent-violet"
          : accent === "slate"
            ? "damolix-accent-slate"
            : "damolix-accent-sky";

  return (
    <div className="damolix-metric-tile">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="damolix-metric-label">{label}</p>
          <p className="damolix-metric-value">{value}</p>
        </div>
        <div className={`damolix-icon-chip ${accentClass}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {note ? <p className="damolix-metric-note">{note}</p> : null}
    </div>
  );
}

export function ToolbarButton({
  children,
  tone = "primary",
  icon: Icon,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: "primary" | "secondary" | "ghost";
  icon?: LucideIcon;
}) {
  const toneClass =
    tone === "secondary"
      ? "damolix-button-secondary"
      : tone === "ghost"
        ? "damolix-button-ghost"
        : "damolix-button-primary";

  return (
    <button className={`${toneClass} ${className}`.trim()} {...props}>
      {Icon ? <Icon className="h-4 w-4" /> : null}
      {children}
    </button>
  );
}

export function Pill({
  children,
  tone = "default",
}: {
  children: ReactNode;
  tone?: "default" | "success" | "warning" | "danger" | "dark";
}) {
  const toneClass =
    tone === "success"
      ? "damolix-pill-success"
      : tone === "warning"
        ? "damolix-pill-warning"
        : tone === "danger"
          ? "damolix-pill-danger"
          : tone === "dark"
            ? "damolix-pill-dark"
            : "damolix-pill";

  return <span className={toneClass}>{children}</span>;
}

export function TableShell({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <SurfaceCard>
      <div className="flex flex-col gap-2 border-b border-white/70 pb-5">
        <h3 className="text-xl font-bold tracking-tight text-slate-950">{title}</h3>
        {description ? <p className="text-sm leading-7 text-slate-600">{description}</p> : null}
      </div>
      <div className="mt-5 overflow-hidden rounded-[1.6rem] border border-slate-200/80 bg-white/80">
        {children}
      </div>
    </SurfaceCard>
  );
}

export function CTAInline({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  return (
    <a href={href} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-950 transition hover:text-sky-700">
      {label}
      <ArrowRight className="h-4 w-4" />
    </a>
  );
}
