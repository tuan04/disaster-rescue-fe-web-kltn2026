import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  FaCheckCircle,
  FaTimesCircle,
  FaTrash,
  FaUpload,
} from "react-icons/fa";
import { formatDateTime } from "@/helpers/dateHelper";

import AppImage from "@/components/ui/common/AppImage";
import Button from "@/components/ui/common/Button";
import Modal from "@/components/ui/common/Modal";
import {
  hazardTypeLabel,
  safePointTypeLabel,
} from "@/contants/mapPointLables";
import {
  updateHazardReport,
  updateSafePoint,
  updateWarehouse,
} from "@/services/dispatch";
import type {
  HazardStatus,
  HazardType,
  MapPointDetailRes,
  SafePointType,
} from "@/types/mapPoint";
import FormField from "@/components/ui/common/FormField";
import WarehouseInventorySection from "@/components/admin/WarehouseInventorySection";

interface EditStrategicPointModalProps {
  open: boolean;
  onClose: () => void;
  point: MapPointDetailRes | null;
}

const safePointOptions: { type: SafePointType; label: string }[] = [
  { type: "EVACUATION_CENTER", label: safePointTypeLabel.EVACUATION_CENTER },
  { type: "MEDICAL_STATION", label: safePointTypeLabel.MEDICAL_STATION },
  { type: "TEMPORARY_CAMP", label: safePointTypeLabel.TEMPORARY_CAMP },
  { type: "WATER_STATION", label: safePointTypeLabel.WATER_STATION },
];

const hazardTypeOptions: { type: HazardType; label: string }[] = [
  { type: "FALLEN_TREE", label: hazardTypeLabel.FALLEN_TREE },
  { type: "LANDSLIDE", label: hazardTypeLabel.LANDSLIDE },
  { type: "FLOOD_DEEP", label: hazardTypeLabel.FLOOD_DEEP },
  { type: "POWER_LINE_DOWN", label: hazardTypeLabel.POWER_LINE_DOWN },
];

const hazardStatusOptions: { status: HazardStatus; label: string }[] = [
  { status: "ACTIVE", label: "Đang nguy hiểm" },
  { status: "RESOLVED", label: "Đã xử lý xong" },
  { status: "REJECTED", label: "Báo cáo giả mạo / Hủy" },
];

const phoneRegex = /^0[3|5|7|8|9][0-9]{8}$/;

export default function EditStrategicPointModal({
  open,
  onClose,
  point,
}: EditStrategicPointModalProps) {
  const queryClient = useQueryClient();

  // Common error state
  const [formError, setFormError] = useState<string | null>(null);

  // Warehouse fields
  const [warehouseName, setWarehouseName] = useState("");
  const [managerPhone, setManagerPhone] = useState("");
  const [warehouseActive, setWarehouseActive] = useState(true);

  // Safe Point fields
  const [safePointName, setSafePointName] = useState("");
  const [safePointType, setSafePointType] = useState<SafePointType>("EVACUATION_CENTER");
  const [contactPhone, setContactPhone] = useState("");
  const [safePointActive, setSafePointActive] = useState(true);

  // Hazard fields
  const [hazardType, setHazardType] = useState<HazardType>("FALLEN_TREE");
  const [hazardStatus, setHazardStatus] = useState<HazardStatus>("ACTIVE");
  const [hazardRadiusMeters, setHazardRadiusMeters] = useState("");
  const [description, setDescription] = useState("");
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [newImages, setNewImages] = useState<File[]>([]);

  // Sync state whenever point changes
  useEffect(() => {
    if (!point || !open) return;
    setFormError(null);
    setNewImages([]);

    if (point.pointType === "WARE_HOUSE") {
      setWarehouseName(point.detail.name || "");
      setManagerPhone(point.detail.managerPhone || "");
      setWarehouseActive(point.detail.isActive ?? true);
    } else if (point.pointType === "SAFE_ZONE") {
      setSafePointName(point.detail.name || "");
      setSafePointType(point.detail.safePointType || "EVACUATION_CENTER");
      setContactPhone(point.detail.contactPhone || "");
      setSafePointActive(point.detail.isActive ?? true);
    } else if (point.pointType === "HAZARD") {
      setHazardType(point.detail.hazardType || "FALLEN_TREE");
      setHazardStatus(point.detail.status || "ACTIVE");
      setHazardRadiusMeters(
        point.detail.radiusMeters != null ? String(point.detail.radiusMeters) : "",
      );
      setDescription(point.detail.description || "");
      setExistingImages(point.detail.imageUrls || []);
    }
  }, [point, open]);

  // Mutations
  const warehouseMutation = useMutation({
    mutationFn: () => {
      if (!point) throw new Error("Không tìm thấy điểm");
      return updateWarehouse(point.id, {
        name: warehouseName.trim(),
        managerPhone: managerPhone.trim() || undefined,
        isActive: warehouseActive,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["strategic-points"] });
      toast.success("Cập nhật kho cứu trợ thành công!");
      onClose();
    },
    onError: (err: any) => {
      setFormError(err?.response?.data?.message || err.message || "Cập nhật kho thất bại");
    },
  });

  const safePointMutation = useMutation({
    mutationFn: () => {
      if (!point) throw new Error("Không tìm thấy điểm");
      return updateSafePoint(point.id, {
        name: safePointName.trim(),
        safePointType,
        contactPhone: contactPhone.trim() || undefined,
        isActive: safePointActive,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["strategic-points"] });
      toast.success("Cập nhật điểm an toàn thành công!");
      onClose();
    },
    onError: (err: any) => {
      setFormError(err?.response?.data?.message || err.message || "Cập nhật điểm an toàn thất bại");
    },
  });

  const hazardMutation = useMutation({
    mutationFn: () => {
      if (!point) throw new Error("Không tìm thấy điểm");
      const parsedRadius = hazardRadiusMeters.trim()
        ? Number(hazardRadiusMeters.trim())
        : undefined;
      return updateHazardReport(
        point.id,
        {
          hazardType,
          status: hazardStatus,
          radiusMeters: parsedRadius,
          description: description.trim() || undefined,
          imageUrls: existingImages,
        },
        newImages.length > 0 ? newImages : undefined,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["strategic-points"] });
      toast.success("Cập nhật báo cáo hiểm họa thành công!");
      onClose();
    },
    onError: (err: any) => {
      setFormError(err?.response?.data?.message || err.message || "Cập nhật hiểm họa thất bại");
    },
  });

  const isSubmitting =
    warehouseMutation.isPending || safePointMutation.isPending || hazardMutation.isPending;

  if (!point || point.pointType === "SOS") {
    return null;
  }

  const handleRemoveExistingImage = (indexToRemove: number) => {
    setExistingImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleRemoveNewImage = (indexToRemove: number) => {
    setNewImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (point.pointType === "WARE_HOUSE") {
      if (!warehouseName.trim()) {
        setFormError("Vui lòng nhập tên kho cứu trợ");
        return;
      }
      if (managerPhone.trim() && !phoneRegex.test(managerPhone.trim())) {
        setFormError("Số điện thoại quản lý không hợp lệ (10 số, bắt đầu 03, 05, 07, 08, 09)");
        return;
      }
      warehouseMutation.mutate();
    } else if (point.pointType === "SAFE_ZONE") {
      if (!safePointName.trim()) {
        setFormError("Vui lòng nhập tên điểm an toàn");
        return;
      }
      if (contactPhone.trim() && !phoneRegex.test(contactPhone.trim())) {
        setFormError("Số điện thoại liên hệ không hợp lệ (10 số, bắt đầu 03, 05, 07, 08, 09)");
        return;
      }
      safePointMutation.mutate();
    } else if (point.pointType === "HAZARD") {
      if (hazardRadiusMeters.trim()) {
        const radiusNum = Number(hazardRadiusMeters.trim());
        if (!Number.isInteger(radiusNum) || radiusNum < 10 || radiusNum > 1000) {
          setFormError("Bán kính ảnh hưởng phải là số nguyên từ 10 đến 1000 mét");
          return;
        }
      }
      hazardMutation.mutate();
    }
  };

  // Modal Title & Icon
  const getModalTitle = (): string => {
    switch (point.pointType) {
      case "WARE_HOUSE":
        return "Chỉnh sửa Kho cứu trợ";
      case "SAFE_ZONE":
        return "Chỉnh sửa Điểm an toàn";
      case "HAZARD":
        return "Chỉnh sửa Điểm hiểm họa";
      default:
        return "Chỉnh sửa Điểm chiến lược";
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size={point.pointType === "WARE_HOUSE" ? "2xl" : "lg"}
      title={getModalTitle()}
      subtitle="Cập nhật các thông số quản trị và tình trạng thực tế của điểm chiến lược."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Read-only metadata fields (disabled FormFields, flat) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {(point.pointType === "WARE_HOUSE" ||
            point.pointType === "SAFE_ZONE" ||
            point.pointType === "HAZARD") && (
            <FormField
              label={
                point.pointType === "WARE_HOUSE"
                  ? "Mã kho"
                  : point.pointType === "SAFE_ZONE"
                    ? "Mã điểm an toàn"
                    : "Mã báo cáo nguy hiểm"
              }
              labelClassName="text-xs font-semibold text-slate-700"
              fieldSize="sm"
              type="text"
              value={point.detail.code || "Chưa có mã"}
              disabled
            />
          )}

          <FormField
            label="Thời gian tạo"
            labelClassName="text-xs font-semibold text-slate-700"
            fieldSize="sm"
            type="text"
            value={point.createdAt ? formatDateTime(point.createdAt) : "—"}
            disabled
          />

          <FormField
            containerClassName="sm:col-span-2"
            label="Địa chỉ"
            labelClassName="text-xs font-semibold text-slate-700"
            fieldSize="sm"
            type="text"
            value={point.address || "Chưa cập nhật địa chỉ"}
            disabled
          />

          <FormField
            containerClassName="sm:col-span-2"
            label="Tọa độ"
            labelClassName="text-xs font-semibold text-slate-700"
            fieldSize="sm"
            type="text"
            value={`${point.latitude.toFixed(5)}, ${point.longitude.toFixed(5)}`}
            disabled
          />
        </div>
        {/* ================= WAREHOUSE FORM ================= */}
          {point.pointType === "WARE_HOUSE" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tên kho cứu trợ <span className="text-rose-500">*</span>
                </label>
                <FormField
                  type="text"
                  value={warehouseName}
                  onChange={(e) => setWarehouseName(e.target.value)}
                  placeholder="Ví dụ: Kho hàng cứu trợ Miền Trung"
                  className="h-9 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Số điện thoại quản lý
                </label>
                <FormField
                  type="tel"
                  value={managerPhone}
                  onChange={(e) => setManagerPhone(e.target.value)}
                  placeholder="Ví dụ: 0912345678"
                  className="h-9 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                />
                <span className="mt-0.5 block text-[11px] text-slate-400">
                  10 số, bắt đầu bằng 03, 05, 07, 08, 09
                </span>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Trạng thái hoạt động
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="unstyled"
                    type="button"
                    onClick={() => setWarehouseActive(true)}
                    className={`flex items-center justify-center gap-2 rounded-lg border py-2 text-xs font-semibold transition ${
                      warehouseActive
                        ? "border-emerald-500 bg-emerald-50 text-emerald-800 shadow-sm"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <FaCheckCircle className={warehouseActive ? "text-emerald-600" : "text-slate-400"} />
                    Đang hoạt động
                  </Button>
                  <Button variant="unstyled"
                    type="button"
                    onClick={() => setWarehouseActive(false)}
                    className={`flex items-center justify-center gap-2 rounded-lg border py-2 text-xs font-semibold transition ${
                      !warehouseActive
                        ? "border-rose-500 bg-rose-50 text-rose-800 shadow-sm"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <FaTimesCircle className={!warehouseActive ? "text-rose-600" : "text-slate-400"} />
                    Tạm dừng hoạt động
                  </Button>
                </div>
              </div>
            </>
          )}

          {/* ================= SAFE ZONE FORM ================= */}
          {point.pointType === "SAFE_ZONE" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tên điểm an toàn <span className="text-rose-500">*</span>
                </label>
                <FormField
                  type="text"
                  value={safePointName}
                  onChange={(e) => setSafePointName(e.target.value)}
                  placeholder="Ví dụ: Trường THCS Lý Thường Kiệt"
                  className="h-9 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Loại điểm an toàn
                </label>
                <FormField as="select"
                  value={safePointType}
                  onChange={(e) => setSafePointType(e.target.value as SafePointType)}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                >
                  {safePointOptions.map((opt) => (
                    <option key={opt.type} value={opt.type}>
                      {opt.label}
                    </option>
                  ))}
                </FormField>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Số điện thoại liên hệ
                </label>
                <FormField
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="Ví dụ: 0987654321"
                  className="h-9 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                />
                <span className="mt-0.5 block text-[11px] text-slate-400">
                  10 số, bắt đầu bằng 03, 05, 07, 08, 09
                </span>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Trạng thái tiếp nhận
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="unstyled"
                    type="button"
                    onClick={() => setSafePointActive(true)}
                    className={`flex items-center justify-center gap-2 rounded-lg border py-2 text-xs font-semibold transition ${
                      safePointActive
                        ? "border-emerald-500 bg-emerald-50 text-emerald-800 shadow-sm"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <FaCheckCircle className={safePointActive ? "text-emerald-600" : "text-slate-400"} />
                    Đang mở cửa tiếp nhận
                  </Button>
                  <Button variant="unstyled"
                    type="button"
                    onClick={() => setSafePointActive(false)}
                    className={`flex items-center justify-center gap-2 rounded-lg border py-2 text-xs font-semibold transition ${
                      !safePointActive
                        ? "border-rose-500 bg-rose-50 text-rose-800 shadow-sm"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <FaTimesCircle className={!safePointActive ? "text-rose-600" : "text-slate-400"} />
                    Đã đóng / Hết chỗ
                  </Button>
                </div>
              </div>
            </>
          )}

          {/* ================= HAZARD FORM ================= */}
          {point.pointType === "HAZARD" && (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Loại hiểm họa
                  </label>
                  <FormField as="select"
                    value={hazardType}
                    onChange={(e) => setHazardType(e.target.value as HazardType)}
                    className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                  >
                    {hazardTypeOptions.map((opt) => (
                      <option key={opt.type} value={opt.type}>
                        {opt.label}
                      </option>
                    ))}
                  </FormField>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Trạng thái hiểm họa
                  </label>
                  <FormField as="select"
                    value={hazardStatus}
                    onChange={(e) => setHazardStatus(e.target.value as HazardStatus)}
                    className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                  >
                    {hazardStatusOptions.map((opt) => (
                      <option key={opt.status} value={opt.status}>
                        {opt.label}
                      </option>
                    ))}
                  </FormField>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Bán kính ảnh hưởng (mét)
                </label>
                <FormField
                  type="number"
                  min={10}
                  max={1000}
                  step={10}
                  value={hazardRadiusMeters}
                  onChange={(e) => setHazardRadiusMeters(e.target.value)}
                  placeholder="Từ 10 đến 1000m"
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Mô tả chi tiết
                </label>
                <FormField as="textarea"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mô tả mức độ nghiêm trọng, vật cản, phương tiện cần ứng phó..."
                  rows={3}
                  className="w-full rounded-md border border-slate-300 p-2.5 text-sm text-slate-800 outline-none transition focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                />
              </div>

              {/* Existing Images */}
              {existingImages.length > 0 && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Ảnh hiện trường hiện có ({existingImages.length})
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {existingImages.map((url, idx) => (
                      <div key={idx} className="group relative aspect-video overflow-hidden rounded-md border border-slate-200 bg-slate-100">
                        <AppImage
                          src={url}
                          alt="Hiện trường"
                          variant="square"
                          size="custom"
                          className="h-full w-full"
                        />
                        <Button variant="unstyled"
                          type="button"
                          onClick={() => handleRemoveExistingImage(idx)}
                          className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white opacity-80 transition hover:bg-rose-600 hover:opacity-100"
                          title="Xóa ảnh này"
                        >
                          <FaTrash size={10} />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Upload New Images */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tải lên thêm ảnh mới
                </label>
                <div className="flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50">
                    <FaUpload size={12} className="text-slate-500" />
                    <span>Chọn tệp ảnh...</span>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []);
                        setNewImages((prev) => [...prev, ...files]);
                        e.target.value = "";
                      }}
                      className="hidden"
                    />
                  </label>
                  {newImages.length > 0 && (
                    <span className="text-xs text-cyan-700">
                      Đã chọn thêm {newImages.length} ảnh mới
                    </span>
                  )}
                </div>

                {newImages.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {newImages.map((file, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-1.5 rounded-full border border-cyan-200 bg-cyan-50 px-2.5 py-0.5 text-xs text-cyan-800"
                      >
                        <span className="max-w-[150px] truncate">{file.name}</span>
                        <Button variant="unstyled"
                          type="button"
                          onClick={() => handleRemoveNewImage(idx)}
                          className="ml-0.5 text-cyan-600 hover:text-rose-600"
                        >
                          &times;
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* Form Error Banner */}
          {formError && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
              Hủy
            </Button>
            <Button variant="primary" size="sm" type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Đang lưu..." : "Lưu thay đổi"}
            </Button>
          </div>
      </form>

      {point.pointType === "WARE_HOUSE" && (
        <div className="mt-5 border-t border-slate-200 pt-5">
          <WarehouseInventorySection
            warehouseId={point.id}
            warehouseName={point.detail.name || "Kho cứu trợ"}
          />
        </div>
      )}
    </Modal>
  );
}
