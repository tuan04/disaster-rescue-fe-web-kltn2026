import { useEffect, useState } from "react";
import Button from "./Button";

export type QuantityInputSize = "sm" | "md";

export type QuantityInputProps = {
  /** Giá trị số lượng hiện tại */
  value: number;
  /** Callback khi thay đổi số lượng */
  onChange: (nextValue: number) => void;
  /** Giá trị tối thiểu (mặc định 0) */
  min?: number;
  /** Giá trị tối đa (tùy chọn) */
  max?: number;
  /** Bước tăng/giảm (mặc định 1) */
  step?: number;
  /** Kích thước component */
  size?: QuantityInputSize;
  /** Vô hiệu hóa tương tác */
  disabled?: boolean;
  /** Làm nổi bật khi giá trị đã thay đổi / được chọn */
  highlight?: boolean;
  /** Trạng thái lỗi (VD: vượt quá tồn kho) */
  error?: boolean;
  /** Nhãn hỗ trợ truy cập */
  ariaLabel?: string;
  className?: string;
};

const sizeClasses: Record<
  QuantityInputSize,
  { container: string; button: string; input: string }
> = {
  sm: {
    container: "h-8",
    button: "w-8",
    input: "w-12 text-xs",
  },
  md: {
    container: "h-9",
    button: "w-9",
    input: "w-14 text-sm",
  },
};

export function QuantityInput({
  value,
  onChange,
  min = 0,
  max,
  step = 1,
  size = "md",
  disabled = false,
  highlight = false,
  error = false,
  ariaLabel = "Số lượng",
  className = "",
}: QuantityInputProps) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const clamp = (num: number) => {
    let clamped = Math.max(min, num);
    if (max !== undefined) {
      clamped = Math.min(max, clamped);
    }
    return clamped;
  };

  const canDecrease = !disabled && value > min;
  const canIncrease = !disabled && (max === undefined || value < max);

  const handleDecrease = () => {
    if (!canDecrease) return;
    onChange(clamp(value - step));
  };

  const handleIncrease = () => {
    if (!canIncrease) return;
    onChange(clamp(value + step));
  };

  const handleInputChange = (raw: string) => {
    const digitsOnly = raw.replace(/[^0-9]/g, "");
    setDraft(digitsOnly);
    if (digitsOnly === "") {
      onChange(min);
      return;
    }
    const parsed = Number.parseInt(digitsOnly, 10);
    if (!Number.isNaN(parsed)) {
      onChange(clamp(parsed));
    }
  };

  const handleBlur = () => {
    setDraft(String(value));
  };

  const styles = sizeClasses[size];
  const frameClass = error
    ? "border-rose-500 divide-rose-200"
    : highlight
      ? "border-cyan-600 divide-cyan-200"
      : "border-slate-300 divide-slate-300";

  const textClass = error
    ? "text-rose-600 font-semibold"
    : highlight
      ? "text-cyan-700 font-semibold"
      : "text-slate-900 font-medium";

  return (
    <div
      className={`inline-flex items-stretch overflow-hidden rounded-xs border bg-white divide-x ${frameClass} ${styles.container} ${
        disabled ? "opacity-60" : ""
      } ${className}`.trim()}
    >
      <Button
        variant="unstyled"
        type="button"
        onClick={handleDecrease}
        disabled={!canDecrease}
        title="Giảm"
        aria-label={`Giảm ${ariaLabel}`}
        className={`flex shrink-0 items-center justify-center transition-colors ${styles.button} ${
          canDecrease
            ? "text-slate-600 hover:bg-slate-50 active:bg-slate-100"
            : "cursor-not-allowed text-slate-300"
        }`}
      >
        <svg
          width="11"
          height="11"
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M2 6H10"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </Button>

      <input
        type="text"
        inputMode="numeric"
        aria-label={ariaLabel}
        value={draft}
        disabled={disabled}
        onChange={(e) => handleInputChange(e.target.value)}
        onBlur={handleBlur}
        className={`min-w-0 bg-transparent px-1 text-center outline-none ${styles.input} ${textClass}`}
      />

      <Button
        variant="unstyled"
        type="button"
        onClick={handleIncrease}
        disabled={!canIncrease}
        title="Tăng"
        aria-label={`Tăng ${ariaLabel}`}
        className={`flex shrink-0 items-center justify-center transition-colors ${styles.button} ${
          canIncrease
            ? "text-slate-600 hover:bg-slate-50 active:bg-slate-100"
            : "cursor-not-allowed text-slate-300"
        }`}
      >
        <svg
          width="11"
          height="11"
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M6 2V10M2 6H10"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </Button>
    </div>
  );
}

export default QuantityInput;
