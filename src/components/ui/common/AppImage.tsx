import { useState, type ReactNode } from "react";
import { FaImage, FaUser } from "react-icons/fa";

export type AppImageVariant = "avatar" | "thumbnail" | "rounded" | "square" | "photo";
export type AppImageSize = "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "custom";
export type AppImageFit = "cover" | "contain";

export interface AppImageProps {
  src?: string | null;
  alt?: string;
  /** Kiểu hiển thị ảnh: avatar tròn, thumbnail vật tư, rounded, square hoặc photo */
  variant?: AppImageVariant;
  /** Kích thước chuẩn (tự bỏ qua nếu truyền width/height trong className) */
  size?: AppImageSize;
  /** Cách canh ảnh trong khung */
  fit?: AppImageFit;
  /** Tên dùng để tạo chữ viết tắt khi variant="avatar" không có ảnh hoặc lỗi tải */
  name?: string | null;
  /** Nội dung fallback tùy chỉnh khi không có ảnh hoặc ảnh bị lỗi */
  fallback?: ReactNode;
  /** Class cho khung chứa ảnh */
  className?: string;
  /** Class cho thẻ img bên trong */
  imgClassName?: string;
  /** Class cho nền fallback (mặc định avatar dùng bg-cyan-700 text-white) */
  fallbackClassName?: string;
  title?: string;
  loading?: "lazy" | "eager";
  onClick?: () => void;
}

const SIZE_CLASSES: Record<Exclude<AppImageSize, "custom">, string> = {
  xs: "h-7 w-7 text-[11px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-xs",
  lg: "h-12 w-12 text-sm",
  xl: "h-16 w-16 text-lg",
  "2xl": "h-24 w-24 text-xl",
};

const ICON_SIZES: Record<Exclude<AppImageSize, "custom">, number> = {
  xs: 12,
  sm: 13,
  md: 15,
  lg: 18,
  xl: 22,
  "2xl": 26,
};

const VARIANT_CLASSES: Record<AppImageVariant, string> = {
  avatar: "rounded-full border border-slate-200/80",
  thumbnail: "rounded-md border border-slate-200 bg-slate-100",
  rounded: "rounded-lg border border-slate-200 bg-slate-100",
  square: "rounded-none bg-slate-100",
  photo: "rounded-md border border-slate-200 bg-slate-100",
};

const getInitials = (name?: string | null): string => {
  const cleaned = (name || "").trim();
  if (!cleaned) return "";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[parts.length - 2][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
};

const hasTokenPrefix = (className: string, regex: RegExp) =>
  className.split(/\s+/).some((token) => regex.test(token));

export default function AppImage({
  src,
  alt = "",
  variant = "rounded",
  size = "md",
  fit = "cover",
  name,
  fallback,
  className = "",
  imgClassName = "",
  fallbackClassName = "",
  title,
  loading = "lazy",
  onClick,
}: AppImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const normalizedSrc = src?.trim() || "";
  const showImage = Boolean(normalizedSrc) && failedSrc !== normalizedSrc;

  const hasCustomSize =
    size === "custom" ||
    hasTokenPrefix(className, /^(?:[a-z]+:)*(?:w-|h-|size-)/);

  const hasCustomBg = hasTokenPrefix(fallbackClassName || className, /^(?:[a-z]+:)*bg-/);
  const hasCustomText = hasTokenPrefix(fallbackClassName || className, /^(?:[a-z]+:)*text-/);

  const sizeClass = hasCustomSize ? "" : SIZE_CLASSES[size];

  const iconSize = ICON_SIZES[size === "custom" ? "md" : size];

  const defaultFallbackStyle =
    variant === "avatar"
      ? `${hasCustomBg ? "" : "bg-cyan-700"} ${hasCustomText ? "" : "text-white"} font-semibold`
      : `${hasCustomBg ? "" : "bg-slate-100"} ${hasCustomText ? "" : "text-slate-400"}`;

  const initials = variant === "avatar" ? getInitials(name || alt) : "";

  const renderFallback = () => {
    if (fallback !== undefined) {
      return fallback;
    }

    if (variant === "avatar") {
      if (initials) {
        return <span className="select-none leading-none">{initials}</span>;
      }
      return <FaUser size={iconSize} />;
    }

    return <FaImage size={iconSize} />;
  };

  const containerClasses = [
    "relative inline-flex shrink-0 items-center justify-center overflow-hidden",
    VARIANT_CLASSES[variant],
    sizeClass,
    !showImage ? defaultFallbackStyle : "",
    !showImage ? fallbackClassName : "",
    onClick ? "cursor-pointer" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const imageClasses = [
    "h-full w-full",
    fit === "contain" ? "object-contain" : "object-cover",
    imgClassName,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={containerClasses}
      title={title ?? (alt || name || undefined)}
      onClick={onClick}
    >
      {showImage ? (
        <img
          src={normalizedSrc}
          alt={alt || name || "Hình ảnh"}
          loading={loading}
          className={imageClasses}
          onError={() => setFailedSrc(normalizedSrc)}
        />
      ) : (
        renderFallback()
      )}
    </div>
  );
}
