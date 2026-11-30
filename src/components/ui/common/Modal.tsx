import { useEffect, type ReactNode } from "react";
import { IoClose } from "react-icons/io5";
import Button from "./Button";

type ModalProps = {
  open: boolean;
  title?: string;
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

export default function Modal({ open, title, size = "md", children, onClose }: ModalProps) {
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
        <div className="mb-5 flex items-start justify-between gap-4">
          {title ? <h2 className="text-title-sm font-bold">{title}</h2> : null}
          <Button
            variant="unstyled"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-slate-100 hover:text-text"
            aria-label="Đóng"
            onClick={onClose}
          >
            <IoClose size={22} />
          </Button>
        </div>

        {children}
      </section>
    </div>
  );
}
