import type { ReactNode } from "react";
import { FaEdit, FaEye, FaTrash } from "react-icons/fa";
import Button from "@/components/ui/common/Button";
import Section, { type SectionProps } from "@/components/ui/common/Section";
import Tag, { type TagProps } from "@/components/ui/common/Tag";

type AdminCardProps = SectionProps;

export function AdminCard(props: AdminCardProps) {
  return <Section {...props} />;
}

export function StatusTag(props: TagProps) {
  return <Tag {...props} />;
}

export type DataTableColumn<T> = {
  key: string;
  title: ReactNode;
  className?: string;
  render: (record: T) => ReactNode;
};

type DataTableProps<T extends { key: string }> = {
  columns: DataTableColumn<T>[];
  rows: T[];
};

export function DataTable<T extends { key: string }>({ columns, rows }: DataTableProps<T>) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-slate-50">
          <tr>
            {columns.map((column, index) => {
              const isFirst = index === 0;
              const isLast = columns.length > 1 && index === columns.length - 1;
              const positionClass = isFirst
                ? "text-left"
                : isLast
                  ? "w-px whitespace-nowrap text-right"
                  : "";

              return (
                <th
                  key={column.key}
                  scope="col"
                  className={`whitespace-nowrap px-4 py-3 font-semibold text-slate-600 ${positionClass} ${column.className ?? ""}`.trim()}
                >
                  {column.title}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {rows.map((row) => (
            <tr key={row.key} className="hover:bg-slate-50">
              {columns.map((column, index) => {
                const isFirst = index === 0;
                const isLast = columns.length > 1 && index === columns.length - 1;
                const positionClass = isFirst
                  ? "text-left"
                  : isLast
                    ? "w-px whitespace-nowrap text-right [&>div]:justify-end"
                    : "";

                return (
                  <td
                    key={column.key}
                    className={`px-4 py-3 text-slate-700 ${positionClass} ${column.className ?? ""}`.trim()}
                  >
                    {column.render(row)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type StatCardProps = {
  title: string;
  value: number;
  tone: "danger" | "warning" | "success";
  icon: ReactNode;
  suffix?: ReactNode;
};

const statToneText = {
  danger: "text-danger",
  warning: "text-amber-700",
  success: "text-success",
};

export function StatCard({ title, value, tone, icon, suffix }: StatCardProps) {
  return (
    <Section>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">{title}</p>
          <div className={`mt-2 flex items-center gap-2 text-3xl font-bold ${statToneText[tone]}`}>
            {icon}
            <span>{value}</span>
          </div>
        </div>
        {suffix ? <div className={`mt-8 text-xs font-medium ${statToneText[tone]}`}>{suffix}</div> : null}
      </div>
    </Section>
  );
}

export type TableActionsProps = {
  /** Callback khi bấm Xem */
  onView?: () => void;
  showView?: boolean;
  viewLabel?: string;
  viewDisabled?: boolean;

  /** Callback khi bấm Sửa */
  onEdit?: () => void;
  showEdit?: boolean;
  editLabel?: string;
  editDisabled?: boolean;

  /** Callback khi bấm Xóa */
  onDelete?: () => void;
  showDelete?: boolean;
  deleteLabel?: string;
  deleteDisabled?: boolean;

  /** Thao tác bổ sung riêng của từng trang (vd: nút Duyệt, Cấp phát, Từ chối...) */
  children?: ReactNode;

  /** Căn chỉnh vị trí */
  align?: "left" | "right" | "center";
  className?: string;
};

export function TableActions({
  onView,
  showView = true,
  viewLabel = "Xem",
  viewDisabled = false,

  onEdit,
  showEdit = true,
  editLabel = "Sửa",
  editDisabled = false,

  onDelete,
  showDelete = true,
  deleteLabel = "Xóa",
  deleteDisabled = false,

  children,
  align = "left",
  className = "",
}: TableActionsProps) {
  const alignClass =
    align === "right"
      ? "justify-end"
      : align === "center"
        ? "justify-center"
        : "justify-start";

  return (
    <div className={`inline-flex flex-nowrap items-center gap-1 ${alignClass} ${className}`.trim()}>
      {children}

      {showView && onView && (
        <Button
          variant="ghost"
          size="icon"
          className="text-primary hover:bg-slate-100 hover:text-primary/80"
          icon={<FaEye size={14} />}
          onClick={onView}
          disabled={viewDisabled}
          title={viewLabel}
          aria-label={viewLabel}
        />
      )}

      {showEdit && onEdit && (
        <Button
          variant="ghost"
          size="icon"
          className="text-amber-600 hover:bg-amber-50 hover:text-amber-700"
          icon={<FaEdit size={14} />}
          onClick={onEdit}
          disabled={editDisabled}
          title={editLabel}
          aria-label={editLabel}
        />
      )}

      {showDelete && onDelete && (
        <Button
          variant="ghost"
          size="icon"
          className="text-danger hover:bg-red-50 hover:text-danger/80"
          icon={<FaTrash size={13} />}
          onClick={onDelete}
          disabled={deleteDisabled}
          title={deleteLabel}
          aria-label={deleteLabel}
        />
      )}
    </div>
  );
}