import { useEffect, type ReactNode } from "react";
import { IoClose } from "react-icons/io5";
import Button from "./Button";

type ModalProps = {
  open: boolean;
  title?: string;
  subtitle?: string;
  headerLeft?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "2xl" | "3xl";
  children: ReactNode;
  onClose: () => void;
};

const modalSizeClass: Record<NonNullable<ModalProps["size"]>, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
  "3xl": "max-w-3xl",
};

export default function Modal({
  open,
  title,
  subtitle,
  headerLeft,
  size = "md",
  children,
  onClose,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
      <Button
        variant="unstyled"
        className="absolute inset-0 bg-black/50"
        aria-label="Đóng modal"
        onClick={onClose}
      />

      <section
        className={`relative w-full ${modalSizeClass[size]} max-h-[90vh] overflow-y-auto rounded-lg bg-surface p-6 text-text shadow-xl`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="mb-5 border-b border-slate-100 pb-4">
          <div className="flex items-center justify-between gap-3">
            {(headerLeft || title) ? (
              <div className="flex min-w-0 items-center gap-1.5">
                {headerLeft ? (
                  <div className="flex shrink-0 items-center">{headerLeft}</div>
                ) : null}
                {title ? (
                  <h2 className="text-title-sm leading-8 font-bold text-slate-900">
                    {title}
                  </h2>
                ) : null}
              </div>
            ) : null}
            <Button
              variant="unstyled"
              className="ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-slate-100 hover:text-text"
              aria-label="Đóng"
              onClick={onClose}
            >
              <IoClose size={22} />
            </Button>
          </div>
          {subtitle ? (
            <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
          ) : null}
        </div>

        {children}
      </section>
    </div>
  );
}
