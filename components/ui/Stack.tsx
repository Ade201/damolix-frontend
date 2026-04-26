import type { CSSProperties, ElementType, ReactNode } from "react";
import { cx } from "@/components/ui/cx";

const gapMap = {
  4: "var(--space-4)",
  8: "var(--space-8)",
  12: "var(--space-12)",
  16: "var(--space-16)",
  24: "var(--space-24)",
  32: "var(--space-32)",
  48: "var(--space-48)",
  64: "var(--space-64)",
} as const;

type StackGap = keyof typeof gapMap;

export default function Stack({
  as,
  gap = 16,
  align = "stretch",
  className,
  style,
  children,
}: {
  as?: ElementType;
  gap?: StackGap;
  align?: CSSProperties["alignItems"];
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const Component = as || "div";

  return (
    <Component
      className={cx("dm-stack", className)}
      style={{
        ...style,
        gap: gapMap[gap],
        alignItems: align,
      }}
    >
      {children}
    </Component>
  );
}
