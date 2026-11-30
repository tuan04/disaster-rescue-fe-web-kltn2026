import type { HTMLAttributes, ReactNode } from "react";

export type TagTone =
  | "default"
  | "primary"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "blue"
  | "magenta"
  | "volcano";

export type TagSize = "sm" | "md";

export type TagProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: TagTone;
  size?: TagSize;
  icon?: ReactNode;
  children: ReactNode;
};

const tagTones: Record<TagTone, string> = {
  default: "bg-slate-200 text-slate-900",
  primary: "bg-primary text-white",
  success: "bg-emerald-600 text-white",
  warning: "bg-amber-400 text-slate-950",
  danger: "bg-rose-600 text-white",
  info: "bg-cyan-600 text-white",
  blue: "bg-blue-600 text-white",
  magenta: "bg-pink-600 text-white",
  volcano: "bg-orange-500 text-white",
};

const tagSizes: Record<TagSize, string> = {
  sm: "px-2 py-0.5 text-xs",
  md: "px-2.5 py-1 text-xs",
};

export function Tag({
  tone = "default",
  size = "sm",
  icon,
  children,
  className = "",
  ...props
}: TagProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-semibold leading-tight ${tagTones[tone]} ${tagSizes[size]} ${className}`.trim()}
      {...props}
    >
      {icon}
      {children}
    </span>
  );
}

export default Tag;
