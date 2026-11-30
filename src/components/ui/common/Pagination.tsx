import Button from "./Button";
import FormField from "./FormField";

export type PaginationProps = {
  /** Trang hiện tại (0-based) */
  page: number;
  /** Số dòng mỗi trang */
  size: number;
  /** Tổng số trang */
  totalPages: number;
  /** Tổng số bản ghi */
  totalElements: number;
  /** Số bản ghi đang hiển thị ở trang hiện tại */
  currentCount: number;
  /** Nhãn đơn vị bản ghi (vd: "vật tư", "đội", "kho", "chiến dịch") */
  itemLabel?: string;
  /** Danh sách tuỳ chọn số dòng mỗi trang */
  pageSizeOptions?: number[];
  /** Trạng thái đang tải dữ liệu */
  loading?: boolean;
  /** Đánh dấu trang cuối (tuỳ chọn, ưu tiên nếu API trả cờ isLast) */
  isLast?: boolean;
  /** Callback chuyển trang (0-based) */
  onPageChange: (nextPage: number) => void;
  /** Callback đổi số dòng mỗi trang */
  onSizeChange?: (nextSize: number) => void;
  className?: string;
};

export function Pagination({
  page,
  size,
  totalPages,
  totalElements,
  currentCount,
  itemLabel,
  pageSizeOptions = [5, 10, 20, 50],
  loading = false,
  isLast,
  onPageChange,
  onSizeChange,
  className = "",
}: PaginationProps) {
  const safeTotalPages = Math.max(1, totalPages || 1);
  const startItem = currentCount > 0 ? page * size + 1 : 0;
  const endItem =
    currentCount > 0 ? Math.min(page * size + currentCount, totalElements) : 0;
  const disabledPrev = page <= 0 || loading;
  const disabledNext =
    loading || (isLast !== undefined ? isLast : page + 1 >= safeTotalPages);

  return (
    <div
      className={`flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5 sm:flex-row ${className}`.trim()}
    >
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        {onSizeChange && (
          <>
            <span>Số dòng mỗi trang:</span>
            <FormField
              as="select"
              value={size}
              onChange={(e) => onSizeChange(Number(e.target.value))}
              className="h-8 w-auto rounded border-slate-200 bg-white px-2 text-xs text-slate-700"
              aria-label="Số dòng mỗi trang"
            >
              {pageSizeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </FormField>
          </>
        )}

        <span className={onSizeChange ? "sm:ml-1" : ""}>
          Hiển thị{" "}
          <strong className="font-semibold text-slate-700">
            {startItem} - {endItem}
          </strong>{" "}
          trên{" "}
          <strong className="font-semibold text-slate-700">{totalElements}</strong>
          {itemLabel ? ` ${itemLabel}` : ""}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={disabledPrev}
          onClick={() => onPageChange(Math.max(0, page - 1))}
        >
          Trang trước
        </Button>
        <span className="px-2 text-xs font-medium text-slate-600">
          Trang {page + 1} / {safeTotalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={disabledNext}
          onClick={() => onPageChange(page + 1)}
        >
          Trang sau
        </Button>
      </div>
    </div>
  );
}

export default Pagination;
