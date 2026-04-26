import type { ReactNode } from "react";
import Inline from "@/components/ui/Inline";
import Stack from "@/components/ui/Stack";
import { cx } from "@/components/ui/cx";

export default function PageHeader({
  eyebrow,
  title,
  description,
  badge,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  badge?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("dm-page-header", className)}>
      <Stack gap={16}>
        <Inline gap={8} align="center">
          {eyebrow ? <p className="dm-page-eyebrow">{eyebrow}</p> : null}
          {badge}
        </Inline>
        <div className="dm-page-header-row">
          <div className="min-w-0">
            <h1 className="dm-page-title">{title}</h1>
            {description ? <p className="dm-page-description">{description}</p> : null}
          </div>
          {actions ? <Inline gap={12} justify="flex-end" className="dm-page-actions">{actions}</Inline> : null}
        </div>
      </Stack>
    </div>
  );
}
