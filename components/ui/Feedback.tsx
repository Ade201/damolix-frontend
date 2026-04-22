"use client";

import { Inbox, LoaderCircle, Sparkles, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { SurfaceCard } from "@/components/ui/DamolixPrimitives";

export function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-2xl bg-slate-200/90 ${className}`.trim()} />;
}

export function PageSkeleton({ cards = 3 }: { cards?: number }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: cards }).map((_, index) => (
          <div key={index} className="damolix-metric-tile">
            <SkeletonBlock className="h-3 w-24" />
            <SkeletonBlock className="mt-5 h-11 w-28" />
            <SkeletonBlock className="mt-4 h-3 w-44" />
          </div>
        ))}
      </div>
      <SurfaceCard tone="spotlight">
        <SkeletonBlock className="h-4 w-48" />
        <SkeletonBlock className="mt-5 h-3 w-full" />
        <SkeletonBlock className="mt-3 h-3 w-5/6" />
        <div className="mt-6 grid gap-3">
          <SkeletonBlock className="h-24 w-full" />
          <SkeletonBlock className="h-24 w-full" />
          <SkeletonBlock className="h-24 w-full" />
        </div>
      </SurfaceCard>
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
    <SurfaceCard tone="spotlight" className="text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] bg-white text-slate-900 shadow-sm">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="mt-5 text-xl font-bold tracking-tight text-slate-950">{title}</h3>
      <p className="mx-auto mt-3 max-w-xl text-sm leading-8 text-slate-600">{description}</p>
      {action ? <div className="mt-6 flex justify-center">{action}</div> : null}
    </SurfaceCard>
  );
}

export function InlineLoading({ label = "Loading" }: { label?: string }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm">
      <LoaderCircle className="h-4 w-4 animate-spin" />
      <span>{label}</span>
    </div>
  );
}

export function SuccessState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <SurfaceCard tone="spotlight">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-[20px] bg-white text-slate-900 shadow-sm">
          <Sparkles className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-950">{title}</h3>
          <p className="text-sm text-slate-600">{description}</p>
        </div>
      </div>
    </SurfaceCard>
  );
}
