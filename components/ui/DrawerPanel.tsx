"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import Inline from "@/components/ui/Inline";
import Surface from "@/components/ui/Surface";
import { cx } from "@/components/ui/cx";

export default function DrawerPanel({
  open,
  title,
  description,
  onClose,
  children,
  className,
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  if (!open) return null;

  return (
    <div className="dm-drawer-backdrop" role="presentation" onClick={onClose}>
      <Surface
        as="aside"
        tone="default"
        radius={32}
        shadow="elevated"
        className={cx("dm-drawer-panel", className)}
        role="dialog"
        aria-modal="true"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="dm-drawer-header">
          <div>
            <h2 className="dm-section-title">{title}</h2>
            {description ? <p className="dm-section-description">{description}</p> : null}
          </div>
          <Inline gap={8}>
            <button type="button" className="damolix-button-secondary" onClick={onClose} aria-label="Close panel">
              <X className="h-4 w-4" />
            </button>
          </Inline>
        </div>
        <div className="dm-drawer-body">{children}</div>
      </Surface>
    </div>
  );
}
