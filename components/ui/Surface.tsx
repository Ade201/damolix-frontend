import type { CSSProperties, ElementType, HTMLAttributes, ReactNode } from "react";
import { cx } from "@/components/ui/cx";

type SurfaceTone = "default" | "subtle" | "hero" | "dark";
type SurfaceRadius = 12 | 18 | 24 | 32;
type SurfaceShadow = "soft" | "medium" | "elevated";

export default function Surface({
  as,
  tone = "default",
  radius = 24,
  shadow = "soft",
  padded = true,
  bordered = true,
  className,
  style,
  children,
  ...props
}: HTMLAttributes<HTMLElement> & {
  as?: ElementType;
  tone?: SurfaceTone;
  radius?: SurfaceRadius;
  shadow?: SurfaceShadow;
  padded?: boolean;
  bordered?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const Component = as || "section";

  return (
    <Component
      className={cx(
        "dm-surface",
        `dm-surface-${tone}`,
        `dm-shadow-${shadow}`,
        padded && "dm-surface-padded",
        bordered && "dm-surface-bordered",
        className,
      )}
      style={{
        ...style,
        borderRadius: `var(--radius-${radius})`,
      }}
      {...props}
    >
      {children}
    </Component>
  );
}
