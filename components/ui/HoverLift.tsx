import type { CSSProperties, ElementType, ReactNode } from "react";
import { cx } from "@/components/ui/cx";

export default function HoverLift({
  as,
  className,
  style,
  children,
}: {
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const Component = as || "div";

  return (
    <Component className={cx("dm-hover-lift", className)} style={style}>
      {children}
    </Component>
  );
}
