import type { HTMLAttributes, ReactNode } from "react";

export type DetailListColumns = 1 | 2 | 3;

export type DetailListProps = Omit<HTMLAttributes<HTMLDListElement>, "title"> & {
  /** Số cột trên màn hình sm+ (mặc định 2; từng trang tùy chọn 1, 2 hoặc 3) */
  columns?: DetailListColumns;
  /** Tiêu đề nhóm thông tin nhỏ (tùy chọn) */
  title?: ReactNode;
  /** Nội dung phụ nằm bên phải tiêu đề nhóm (tùy chọn) */
  titleRight?: ReactNode;
  /** Thêm đường kẻ mảnh phía trên để ngăn cách các phần */
  divided?: boolean;
  /** Class cho thẻ bọc ngoài khi có title hoặc divided */
  wrapperClassName?: string;
  children: ReactNode;
};

const columnClasses: Record<DetailListColumns, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-3",
};

export function DetailList({
  columns = 2,
  title,
  titleRight,
  divided = false,
  wrapperClassName = "",
  className = "",
  children,
  ...props
}: DetailListProps) {
  const list = (
    <dl
      className={`grid gap-x-6 gap-y-4 ${columnClasses[columns]} ${className}`.trim()}
      {...props}
    >
      {children}
    </dl>
  );

  if (!title && !titleRight && !divided && !wrapperClassName) {
    return list;
  }

  return (
    <div
      className={`${divided ? "border-t border-slate-100 pt-4" : ""} ${wrapperClassName}`.trim()}
    >
      {(title || titleRight) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {title ? (
            <h4 className="text-sm font-semibold text-slate-900">{title}</h4>
          ) : (
            <span />
          )}
          {titleRight ? (
            <div className="flex items-center gap-2">{titleRight}</div>
          ) : null}
        </div>
      )}
      {list}
    </div>
  );
}

export type DetailItemProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Nhãn phía trên */
  label: ReactNode;
  /** Nội dung phía dưới (có thể truyền qua value hoặc children) */
  value?: ReactNode;
  children?: ReactNode;
  /** Số cột chiếm (mặc định 1; truyền 2 hoặc "full" để trải ngang) */
  span?: 1 | 2 | "full";
  /** Văn bản hiển thị khi không có dữ liệu */
  emptyText?: string;
};

const spanClasses: Record<NonNullable<DetailItemProps["span"]>, string> = {
  1: "",
  2: "sm:col-span-2",
  full: "col-span-full",
};

export function DetailItem({
  label,
  value,
  children,
  span = 1,
  emptyText = "—",
  className = "",
  ...props
}: DetailItemProps) {
  const content = children !== undefined ? children : value;
  const isEmpty =
    content === null ||
    content === undefined ||
    (typeof content === "string" && content.trim() === "");

  return (
    <div
      className={`min-w-0 flex flex-col gap-1 ${spanClasses[span]} ${className}`.trim()}
      {...props}
    >
      <dt className="text-xs font-semibold">{label}</dt>
      <dd className="mt-1 text-sm">
        {isEmpty ? (
          <span className="text-slate-400">{emptyText}</span>
        ) : (
          content
        )}
      </dd>
    </div>
  );
}

export default DetailList;
