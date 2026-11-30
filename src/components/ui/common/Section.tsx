import type { HTMLAttributes, ReactNode } from "react";

export type SectionPadding = "none" | "sm" | "md" | "lg";

export type SectionProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  as?: "section" | "article" | "div";
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  headingId?: string;
  padding?: SectionPadding;
  headerClassName?: string;
  bodyClassName?: string;
  children: ReactNode;
};

const paddingClasses: Record<SectionPadding, string> = {
  none: "",
  sm: "p-4",
  md: "p-5",
  lg: "p-5 sm:p-7",
};

export function Section({
  as = "section",
  title,
  description,
  actions,
  headingId,
  padding = "md",
  className = "",
  headerClassName = "",
  bodyClassName = "",
  children,
  ...props
}: SectionProps) {
  const Component = as;
  const hasHeader = Boolean(title || description || actions);
  const needsBodyWrapper = hasHeader || padding !== "none" || Boolean(bodyClassName);

  return (
    <Component
      className={`border border-slate-200/80 bg-surface shadow-sm ${className}`.trim()}
      {...props}
    >
      {hasHeader ? (
        <div
          className={`flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 px-5 py-4 ${headerClassName}`.trim()}
        >
          <div className="min-w-0">
            {title ? (
              <h2 id={headingId} className="text-base font-semibold text-text">
                {title}
              </h2>
            ) : null}
            {description ? (
              <p className="mt-1 text-sm text-slate-500">{description}</p>
            ) : null}
          </div>
          {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}

      {needsBodyWrapper ? (
        <div className={`${paddingClasses[padding]} ${bodyClassName}`.trim()}>
          {children}
        </div>
      ) : (
        children
      )}
    </Component>
  );
}

export default Section;
