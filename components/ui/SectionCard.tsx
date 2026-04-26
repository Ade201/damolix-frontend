import type { ReactNode } from "react";
import Inline from "@/components/ui/Inline";
import Stack from "@/components/ui/Stack";
import Surface from "@/components/ui/Surface";
import { cx } from "@/components/ui/cx";

export default function SectionCard({
  eyebrow,
  title,
  description,
  actions,
  children,
  tone = "default",
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  tone?: "default" | "subtle" | "hero" | "dark";
  className?: string;
}) {
  return (
    <Surface tone={tone} radius={32} shadow={tone === "hero" ? "elevated" : "medium"} className={cx("dm-section-card", className)}>
      <Stack gap={24}>
        <div className="dm-section-card-head">
          <div className="min-w-0">
            {eyebrow ? <p className="dm-section-eyebrow">{eyebrow}</p> : null}
            <h2 className="dm-section-title">{title}</h2>
            {description ? <p className="dm-section-description">{description}</p> : null}
          </div>
          {actions ? <Inline gap={12} justify="flex-end" className="dm-section-actions">{actions}</Inline> : null}
        </div>
        {children}
      </Stack>
    </Surface>
  );
}
