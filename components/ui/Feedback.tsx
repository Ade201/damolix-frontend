"use client";

import { Inbox, LoaderCircle, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function SkeletonBlock({
  className = "",
}: {
  className?: string;
}) {
  return <div className={`animate-pulse rounded-2xl bg-slate-300/85 ${className}`.trim()} />;
}

export function PageSkeleton({
  cards = 3,
}: {
  cards?: number;
}) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: cards }).map((_, index) => (
          <div key={index} className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm">
            <SkeletonBlock className="h-3 w-24" />
            <SkeletonBlock className="mt-4 h-10 w-28" />
            <SkeletonBlock className="mt-3 h-3 w-40" />
          </div>
        ))}
      </div>
      <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
        <SkeletonBlock className="h-4 w-40" />
        <SkeletonBlock className="mt-4 h-3 w-full" />
        <SkeletonBlock className="mt-2 h-3 w-5/6" />
        <div className="mt-6 grid gap-3">
          <SkeletonBlock className="h-20 w-full" />
          <SkeletonBlock className="h-20 w-full" />
          <SkeletonBlock className="h-20 w-full" />
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon: Icon = Inbox,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <div className="rounded-[2rem] border border-dashed border-slate-300 bg-white/98 p-8 text-center shadow-[0_18px_48px_rgba(15,23,42,0.08)]">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-lg font-black text-slate-950">{title}</h3>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-7 text-slate-800">{description}</p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function InlineLoading({
  label = "Loading",
}: {
  label?: string;
}) {
  return (
    <div className="flex items-center gap-2 text-sm font-medium text-slate-800">
      <LoaderCircle className="h-4 w-4 animate-spin" />
      <span>{label}</span>
    </div>
  );
}
