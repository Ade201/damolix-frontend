"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";
import { cx } from "@/components/ui/cx";

export type BottomNavItem = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
};

export default function BottomNav({ items }: { items: BottomNavItem[] }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile navigation"
      className="
        fixed bottom-4 left-4 right-4 z-50
        grid grid-cols-5 gap-2
        rounded-2xl border border-white/70
        bg-white/90 backdrop-blur
        p-2 shadow-md
        lg:hidden
      "
    >
      {items.map(({ href, label, icon: Icon }) => {
        const active =
          pathname === href || pathname.startsWith(`${href}/`);

        return (
          <Link
            key={href}
            href={href}
            className={cx(
              "flex flex-col items-center justify-center gap-1 text-xs text-gray-500",
              active && "bg-blue-100 text-black font-semibold rounded-xl"
            )}
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}