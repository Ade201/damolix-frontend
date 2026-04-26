import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import Surface from "@/components/ui/Surface";
import Stack from "@/components/ui/Stack";
import { cx } from "@/components/ui/cx";

export default function MetricCard({
  label,
  value,
  note,
  icon: Icon,
  accent = "sky",
  aside,
  className,
}: {
  label: string;
  value: string | number;
  note?: ReactNode;
  icon?: LucideIcon;
  accent?: "sky" | "mint" | "amber" | "slate";
  aside?: ReactNode;
  className?: string;
}) {
  return (
    <Surface className={cx("dm-metric-card", className)} radius={24} shadow="soft">
      <div className="dm-metric-top">
        <div>
          <p className="dm-metric-label">{label}</p>
          <p className="dm-metric-value">{value}</p>
        </div>
        <div className="dm-metric-top-right">
          {aside}
          {Icon ? (
            <div className={cx("dm-metric-icon", `dm-accent-${accent}`)}>
              <Icon className="h-5 w-5" />
            </div>
          ) : null}
        </div>
      </div>
      {note ? (
        <Stack gap={8} className="dm-metric-note">
          {typeof note === "string" ? <p>{note}</p> : note}
        </Stack>
      ) : null}
    </Surface>
  );
}
