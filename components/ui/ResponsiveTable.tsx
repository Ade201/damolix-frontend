import type { ReactNode } from "react";
import { cx } from "@/components/ui/cx";

export type ResponsiveTableColumn<T> = {
  key: string;
  label: string;
  render: (row: T) => ReactNode;
  mobileLabel?: string;
  className?: string;
};

export default function ResponsiveTable<T>({
  columns,
  rows,
  rowKey,
  empty,
  className,
}: {
  columns: ResponsiveTableColumn<T>[];
  rows: T[];
  rowKey: (row: T, index: number) => string | number;
  empty?: ReactNode;
  className?: string;
}) {
  if (!rows.length) {
    return <div className={cx("dm-table-empty", className)}>{empty}</div>;
  }

  return (
    <div className={cx("dm-responsive-table", className)}>
      <table className="dm-table-desktop">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} className={column.className}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={rowKey(row, index)}>
              {columns.map((column) => (
                <td key={column.key} className={column.className}>
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <div className="dm-table-mobile">
        {rows.map((row, index) => (
          <div key={rowKey(row, index)} className="dm-table-mobile-card">
            {columns.map((column) => (
              <div key={column.key} className="dm-table-mobile-row">
                <span className="dm-table-mobile-label">{column.mobileLabel || column.label}</span>
                <div className="dm-table-mobile-value">{column.render(row)}</div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
