import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FaCloudUploadAlt, FaImage, FaTrash } from "react-icons/fa";

import AppImage from "@/components/ui/common/AppImage";
import Modal from "@/components/ui/common/Modal";
import { createItem, updateItem } from "@/services/item";
import {
  itemUnitList,
  type ItemResponse,
  type ItemUnit,
} from "@/types/item";
import Button from "@/components/ui/common/Button";
import FormField from "@/components/ui/common/FormField";

interface ItemFormModalProps {
  open: boolean;
  onClose: () => void;
  item?: ItemResponse | null;
}

export default function ItemFormModal({
  open,
  onClose,
  item,
}: ItemFormModalProps) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(item);

  const [name, setName] = useState("");
  const [unit, setUnit] = useState<ItemUnit>("CAI");
  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  useEffect(() => {
    if (item) {
      setName(item.name || "");
      setUnit(item.unit || "CAI");
      setImageUrl(item.imageUrl || "");
      setImagePreview(item.imageUrl || null);
      setImageFile(null);
    } else {
      setName("");
      setUnit("CAI");
      setImageUrl("");
      setImagePreview(null);
      setImageFile(null);
    }
  }, [item, open]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        toast.error("Vui lòng chỉ chọn tệp hình ảnh");
        return;
      }
      setImageFile(file);
      const preview = URL.createObjectURL(file);
      setImagePreview(preview);
    }
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview(null);
    setImageUrl("");
  };

  const mutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("unit", unit);

      if (imageFile) {
        formData.append("image", imageFile);
      } else if (imageUrl.trim()) {
        formData.append("imageUrl", imageUrl.trim());
      }

      if (isEdit && item) {
        return updateItem(item.id, formData);
      }
      return createItem(formData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-items"] });
      toast.success(
        isEdit
          ? `Cập nhật vật tư "${name}" thành công!`
          : `Thêm mới vật tư "${name}" thành công!`
      );
      onClose();
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Có lỗi xảy ra khi lưu vật tư";
      toast.error(msg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Vui lòng nhập tên vật tư");
      return;
    }
    mutation.mutate();
  };

  return (
    <Modal
      open={open}
      title={isEdit ? "Chỉnh sửa thông tin vật tư" : "Thêm mới vật tư cứu trợ"}
      size="lg"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {item && (
          <FormField
            label="Mã vật phẩm"
            labelClassName="text-xs font-semibold text-text"
            fieldSize="sm"
            type="text"
            value={item.code || "Chưa có mã"}
            disabled
          />
        )}
        {/* Tên vật tư */}
        <div>
          <label className="mb-1 block text-xs font-semibold text-text">
            Tên vật tư cứu trợ <span className="text-danger">*</span>
          </label>
          <FormField
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="VD: Áo phao cứu sinh loại 1, Lương khô quân đội 702..."
            className="h-10 w-full rounded-md border border-slate-300 bg-surface px-3 text-sm text-text outline-none transition-colors focus:border-secondary focus:ring-1 focus:ring-secondary dark:border-white/10"
          />
        </div>

        {/* Đơn vị tính */}
        <div>
          <label className="mb-1 block text-xs font-semibold text-text">
            Đơn vị tính <span className="text-danger">*</span>
          </label>
          <FormField as="select"
            value={unit}
            onChange={(e) => setUnit(e.target.value as ItemUnit)}
            className="h-10 w-full rounded-md border border-slate-300 bg-surface px-3 text-sm text-text outline-none transition-colors focus:border-secondary focus:ring-1 focus:ring-secondary dark:border-white/10"
          >
            {itemUnitList.map((u) => (
              <option key={u.value} value={u.value}>
                {u.label} ({u.value})
              </option>
            ))}
          </FormField>
        </div>

        {/* Tải ảnh lên S3 hoặc nhập URL */}
        <div>
          <label className="mb-1 block text-xs font-semibold text-text">
            Hình ảnh minh họa vật phẩm (Tùy chọn)
          </label>

          <div className="mt-1 flex items-center gap-4">
            {/* Box preview */}
            <div className="relative h-24 w-24 shrink-0">
              <AppImage
                src={imagePreview}
                alt="Preview"
                variant="rounded"
                size="2xl"
                className="border-dashed border-slate-300 dark:border-white/20"
                fallbackClassName="bg-background text-text-muted"
                fallback={
                  <div className="flex flex-col items-center justify-center text-text-muted">
                    <FaImage size={24} />
                    <span className="mt-1 text-[10px]">Chưa có ảnh</span>
                  </div>
                }
              />
              {imagePreview && (
                <Button variant="unstyled"
                  type="button"
                  onClick={handleRemoveImage}
                  className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-danger/80 text-white hover:bg-danger"
                  title="Xóa ảnh"
                >
                  <FaTrash size={10} />
                </Button>
              )}
            </div>

            {/* Upload controls */}
            <div className="flex-1 space-y-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-slate-300 bg-surface px-3 py-1.5 text-xs font-medium text-text shadow-sm transition-colors hover:bg-background dark:border-white/10">
                <FaCloudUploadAlt className="text-secondary text-base" />
                <span>{imageFile ? "Đổi ảnh khác" : "Tải ảnh từ máy lên S3"}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <div className="text-xs text-text-muted">
                hoặc nhập liên kết ảnh trực tiếp:
              </div>

              <FormField
                type="url"
                value={imageUrl}
                onChange={(e) => {
                  setImageUrl(e.target.value);
                  if (!imageFile) setImagePreview(e.target.value || null);
                }}
                placeholder="https://example.com/hinh-anh.jpg"
                className="h-8 w-full rounded border border-slate-200 bg-surface px-2.5 text-xs text-text outline-none focus:border-secondary dark:border-white/10"
              />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4 dark:border-white/10">
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Hủy bỏ
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={mutation.isPending}
          >
            {mutation.isPending
              ? isEdit
                ? "Đang lưu..."
                : "Đang tạo..."
              : isEdit
              ? "Cập nhật vật tư"
              : "Thêm vật tư"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

