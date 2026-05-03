"use client";

import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

/*
|--------------------------------------------------------------------------
SECTION HEADER
|--------------------------------------------------------------------------
*/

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
    <div className="flex items-start justify-between gap-6">
      <div>
        {eyebrow && (
          <p className="text-[11px] uppercase tracking-[0.22em] text-neutral-400">
            {eyebrow}
          </p>
        )}

        <h2 className="mt-1 text-[22px] font-semibold tracking-tight text-neutral-900">
          {title}
        </h2>

        {description && (
          <p className="mt-1 text-sm text-neutral-500">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}

/*
|--------------------------------------------------------------------------
SURFACE CARD
|--------------------------------------------------------------------------
*/

export function SurfaceCard({
  children,
  tone = "default",
  className = "",
}: {
  children: ReactNode;
  tone?: "default" | "muted" | "spotlight" | "dark";
  className?: string;
}) {
  const toneStyles = {
    default:
      "bg-white border border-neutral-200",
    muted:
      "bg-neutral-50 border border-neutral-200",
    spotlight:
      "bg-indigo-50 border border-indigo-100",
    dark:
      "bg-neutral-900 text-white border border-neutral-800",
  };

  return (
    <section
      className={`rounded-lg p-6 ${toneStyles[tone]} ${className}`}
    >
      {children}
    </section>
  );
}

/*
|--------------------------------------------------------------------------
METRIC TILE (STRIPE-STYLE KPI PANEL)
|--------------------------------------------------------------------------
*/

export function MetricTile({
  label,
  value,
  note,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  note?: string;
  icon?: LucideIcon;
  accent?: string;
}) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white px-5 py-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
          {label}
        </p>

        {Icon && (
          <Icon className="h-4 w-4 text-neutral-400" />
        )}
      </div>

      <p className="mt-2 text-2xl font-semibold tracking-tight text-neutral-900">
        {value}
      </p>

      {note && (
        <p className="mt-1 text-xs text-neutral-500">
          {note}
        </p>
      )}
    </div>
  );
}

/*
|--------------------------------------------------------------------------
BUTTON SYSTEM
|--------------------------------------------------------------------------
*/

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
  const toneStyles = {
    primary:
      "bg-neutral-900 text-white hover:bg-neutral-800",
    secondary:
      "border border-neutral-300 bg-white hover:bg-neutral-50",
    ghost:
      "hover:bg-neutral-100 text-neutral-600",
  };

  return (
    <button
      className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition ${toneStyles[tone]} ${className}`}
      {...props}
    >
      {Icon && <Icon className="h-4 w-4" />}
      {children}
    </button>
  );
}

/*
|--------------------------------------------------------------------------
PILL BADGES
|--------------------------------------------------------------------------
*/

export function Pill({
  children,
  tone = "default",
}: {
  children: ReactNode;
  tone?: "default" | "success" | "warning" | "danger" | "dark";
}) {
  const toneStyles = {
    default:
      "bg-neutral-100 text-neutral-700",
    success:
      "bg-emerald-100 text-emerald-700",
    warning:
      "bg-amber-100 text-amber-700",
    danger:
      "bg-rose-100 text-rose-700",
    dark:
      "bg-neutral-900 text-white",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${toneStyles[tone]}`}
    >
      {children}
    </span>
  );
}

/*
|--------------------------------------------------------------------------
TABLE CONTAINER
|--------------------------------------------------------------------------
*/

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
      <div className="border-b border-neutral-200 pb-4">
        <h3 className="text-lg font-semibold tracking-tight text-neutral-900">
          {title}
        </h3>

        {description && (
          <p className="mt-1 text-sm text-neutral-500">
            {description}
          </p>
        )}
      </div>

      <div className="mt-4 overflow-hidden rounded-md border border-neutral-200">
        {children}
      </div>
    </SurfaceCard>
  );
}

/*
|--------------------------------------------------------------------------
INLINE CTA LINK
|--------------------------------------------------------------------------
*/

export function CTAInline({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  return (
    <a
      href={href}
      className="inline-flex items-center gap-1 text-sm font-medium text-neutral-900 hover:text-indigo-600"
    >
      {label}
      <ArrowRight className="h-4 w-4" />
    </a>
  );
}