import type { CSSProperties, ElementType, ReactNode } from "react";
import { cx } from "@/components/ui/cx";

export default function FadeIn({
  as,
  delay = 0,
  className,
  style,
  children,
}: {
  as?: ElementType;
  delay?: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const Component = as || "div";

  return (
    <Component
      className={cx("dm-fade-in", className)}
      style={{
        ...style,
        animationDelay: `${delay}ms`,
      }}
    >
      {children}
    </Component>
  );
}
