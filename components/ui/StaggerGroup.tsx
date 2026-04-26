import { Children, type ReactNode } from "react";
import { cx } from "@/components/ui/cx";

export default function StaggerGroup({
  children,
  delayStep = 40,
  className,
}: {
  children: ReactNode;
  delayStep?: number;
  className?: string;
}) {
  return (
    <div className={cx("dm-stagger-group", className)}>
      {Children.map(children, (child, index) => (
        <div className="dm-stagger-item" style={{ animationDelay: `${index * delayStep}ms` }}>
          {child}
        </div>
      ))}
    </div>
  );
}
