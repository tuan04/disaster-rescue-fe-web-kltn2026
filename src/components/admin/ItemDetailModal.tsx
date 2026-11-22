import { FaCalendarAlt, FaEdit, FaFingerprint, FaImage } from "react-icons/fa";

import { AdminButton, StatusTag } from "@/components/ui/admin/AdminUi";
import Modal from "@/components/ui/common/Modal";
import { itemUnitLabels, type ItemResponse } from "@/types/item";

interface ItemDetailModalProps {
  open: boolean;
  onClose: () => void;
  item: ItemResponse | null;
  onEdit?: (item: ItemResponse) => void;
}

export default function ItemDetailModal({
  open,
  onClose,
  item,
  onEdit,
}: ItemDetailModalProps) {
  if (!item) return null;

  return (
    <Modal
      open={open}
      title="Chi tiết vật tư cứu trợ"
      size="md"
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Hình ảnh lớn */}
        <div className="flex h-52 w-full items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-background dark:border-white/10">
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              className="h-full w-full object-contain p-2"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-text-muted">
              <FaImage size={40} />
              <span className="mt-2 text-xs">Chưa có hình ảnh minh họa</span>
            </div>
          )}
        </div>

        {/* Thông tin chính */}
        <div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-title-sm font-bold text-text">{item.name}</h3>
              <div className="mt-1 flex items-center gap-2">
                <StatusTag tone="info">
                  Đơn vị: {itemUnitLabels[item.unit] || item.unit}
                </StatusTag>
                <StatusTag tone={item.isDeleted ? "danger" : "success"}>
                  {item.isDeleted ? "Đã vô hiệu hóa" : "Đang sử dụng"}
                </StatusTag>
              </div>
            </div>
          </div>
        </div>

        {/* Metadata info */}
        <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-background/50 p-3 text-xs dark:divide-white/5 dark:border-white/10">
          <div className="flex items-center justify-between py-2">
            <span className="flex items-center gap-1.5 text-text-muted">
              <FaFingerprint className="text-secondary" />
              <span>Mã vật phẩm:</span>
            </span>
            <span className="font-mono font-medium text-text">{item.code || "Chưa có mã"}</span>
          </div>

          <div className="flex items-center justify-between py-2">
            <span className="flex items-center gap-1.5 text-text-muted">
              <FaCalendarAlt className="text-secondary" />
              <span>Thời gian khởi tạo:</span>
            </span>
            <span className="font-medium text-text">
              {item.createdAt
                ? new Date(item.createdAt).toLocaleDateString("vi-VN", {
                    year: "numeric",
                    month: "2-digit",
                    day: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "-"}
            </span>
          </div>

          <div className="flex items-center justify-between py-2">
            <span className="flex items-center gap-1.5 text-text-muted">
              <FaCalendarAlt className="text-secondary" />
              <span>Cập nhật gần nhất:</span>
            </span>
            <span className="font-medium text-text">
              {item.modifiedAt
                ? new Date(item.modifiedAt).toLocaleDateString("vi-VN", {
                    year: "numeric",
                    month: "2-digit",
                    day: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "-"}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-white/10">
          <AdminButton variant="outline" size="sm" onClick={onClose}>
            Đóng
          </AdminButton>
          {onEdit && (
            <AdminButton
              variant="primary"
              size="sm"
              icon={<FaEdit size={12} />}
              onClick={() => {
                onClose();
                onEdit(item);
              }}
            >
              Chỉnh sửa
            </AdminButton>
          )}
        </div>
      </div>
    </Modal>
  );
}

