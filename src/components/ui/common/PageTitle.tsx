import type { HTMLAttributes, ReactNode } from "react";

export type PageTitleProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  /** Tiêu đề chính của trang */
  title: ReactNode;
  /** Mô tả ngắn bên dưới tiêu đề */
  subtitle?: ReactNode;
  /** Cụm nút hành động bên phải (tuỳ chọn) */
  actions?: ReactNode;
  /** Thẻ heading HTML (mặc định h1) */
  as?: "h1" | "h2";
  /** Class bổ sung cho tiêu đề */
  titleClassName?: string;
  /** Class bổ sung cho subtitle */
  subtitleClassName?: string;
  /** Class bổ sung cho khung actions */
  actionsClassName?: string;
};

export function PageTitle({
  title,
  subtitle,
  actions,
  as = "h1",
  className = "",
  titleClassName = "",
  subtitleClassName = "",
  actionsClassName = "",
  ...props
}: PageTitleProps) {
  const Heading = as;

  return (
    <header
      className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${className}`.trim()}
      {...props}
    >
      <div className="min-w-0">
        <Heading
          className={`text-title font-bold tracking-tight text-slate-900 dark:text-white ${titleClassName}`.trim()}
        >
          {title}
        </Heading>
        {subtitle ? (
          <p
            className={`mt-1 text-sm text-slate-500 dark:text-slate-400 ${subtitleClassName}`.trim()}
          >
            {subtitle}
          </p>
        ) : null}
      </div>

      {actions ? (
        <div
          className={`flex shrink-0 flex-wrap items-center gap-2 ${actionsClassName}`.trim()}
        >
          {actions}
        </div>
      ) : null}
    </header>
  );
}

export default PageTitle;
