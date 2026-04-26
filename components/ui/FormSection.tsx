import type { ReactNode } from "react";
import Stack from "@/components/ui/Stack";
import { cx } from "@/components/ui/cx";

export default function FormSection({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("dm-form-section", className)}>
      <Stack gap={16}>
        <div>
          <h3 className="dm-form-section-title">{title}</h3>
          {description ? <p className="dm-form-section-copy">{description}</p> : null}
        </div>
        {children}
      </Stack>
    </div>
  );
}
