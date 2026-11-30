import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant =
  | "secondary"
  | "primary"
  | "outline"
  | "ghost"
  | "link"
  | "danger"
  | "unstyled";

export type ButtonSize = "sm" | "md" | "lg" | "icon" | "none";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  children?: ReactNode;
};

const variantClasses: Record<Exclude<ButtonVariant, "unstyled">, string> = {
  secondary: "bg-secondary font-semibold text-primary",
  primary: "bg-primary font-medium text-white hover:bg-primary/90",
  outline: "border border-slate-300 bg-white font-medium text-text hover:bg-slate-50",
  ghost: "font-medium text-text hover:bg-slate-100",
  link: "h-auto p-0 font-medium text-primary hover:text-primary/75",
  danger: "h-auto p-0 font-medium text-danger hover:text-danger/75",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-xs",
  md: "h-9 px-4 text-sm",
  lg: "h-9 px-5 text-sm",
  icon: "h-9 w-9 p-0",
  none: "h-9 px-3 text-sm",
};

/**
 * Loại bỏ các class cố tình ghi đè chiều cao (h-*, min-h-*, py-*)
 * hoặc bo góc (rounded*) để tất cả Button luôn đồng nhất chiều cao và bo góc.
 */
function stripLockedSizingClasses(className: string): string {
  return className
    .split(/\s+/)
    .filter(
      (token) =>
        token &&
        !/^!?(?:h-|min-h-|max-h-|py-|rounded(?:$|-))/.test(token) &&
        !/^(?:h-|min-h-|max-h-|py-|rounded(?:$|-)).*!$/.test(token)
    )
    .join(" ");
}

export function Button({
  variant = "secondary",
  size = "md",
  icon,
  children,
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  if (variant === "unstyled") {
    return (
      <button
        type={type}
        className={`cursor-pointer ${className}`.trim()}
        {...props}
      >
        {icon}
        {children}
      </button>
    );
  }

  const isTextLink = variant === "link" || variant === "danger";
  const sanitizedClassName = isTextLink
    ? className
    : stripLockedSizingClasses(className);

  const sizing = isTextLink ? "text-sm font-medium" : sizeClasses[size];

  const hasCustomText = /(?:^|\s)!?text-/.test(sanitizedClassName);
  const hasCustomHoverBg = /(?:^|\s)!?hover:bg-/.test(sanitizedClassName);

  const resolvedVariantClass =
    variant === "ghost"
      ? `font-medium ${hasCustomText ? "" : "text-text"} ${hasCustomHoverBg ? "" : "hover:bg-slate-100"}`.trim()
      : variant === "link" && hasCustomText
        ? "h-auto p-0 font-medium"
        : variantClasses[variant];

  return (
    <button
      type={type}
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/40 hover:cursor-pointer disabled:pointer-events-none disabled:opacity-50 ${resolvedVariantClass} ${sizing} ${sanitizedClassName}`.trim()}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}

export default Button;
