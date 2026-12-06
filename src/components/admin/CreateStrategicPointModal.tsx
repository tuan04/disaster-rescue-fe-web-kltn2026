import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { RootState } from "@/store/store";
import {
  FaCampground,
  FaExclamationTriangle,
  FaHospital,
  FaMapMarkedAlt,
  FaMapMarkerAlt,
  FaShieldAlt,
  FaTint,
  FaUniversity,
  FaWarehouse,
} from "react-icons/fa";
import Button from "@/components/ui/common/Button";
import Modal from "@/components/ui/common/Modal";
import FormField from "@/components/ui/common/FormField";
import MapPickerModal from "@/components/admin/MapPickerModal";
import PlaceSearchBox from "@/components/map/PlaceSearchBox";
import { hazardTypeLabel, safePointTypeLabel } from "@/contants/mapPointLables";
import {
  createHazardReport,
  createSafePoint,
  createWarehouse,
} from "@/services/dispatch";
import type { HazardType, SafePointType } from "@/types/mapPoint";

// ---------- Props ----------
interface CreateStrategicPointModalProps {
  open: boolean;
  onClose: () => void;
  /** Nếu truyền, bỏ qua bước chọn loại điểm và mở thẳng form tạo loại điểm tương ứng */
  fixedCategory?: PointCategory;
}

const DEFAULT_HAZARD_RADIUS_METERS: Record<HazardType, number> = {
  FALLEN_TREE: 40,
  POWER_LINE_DOWN: 60,
  FLOOD_DEEP: 120,
  LANDSLIDE: 200,
};

type PointCategory = "SAFE_ZONE" | "WARE_HOUSE" | "HAZARD";

// ---------- Component ----------
export default function CreateStrategicPointModal({
  open,
  onClose,
  fixedCategory,
}: CreateStrategicPointModalProps) {
  const queryClient = useQueryClient();
  const userPhone = useSelector((state: RootState) => state.auth.user?.phone ?? "");

  // Steps
  const [step, setStep] = useState<1 | 2>(fixedCategory ? 2 : 1);
  const [category, setCategory] = useState<PointCategory>(fixedCategory ?? "SAFE_ZONE");

  // Map / location
  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState<number | "">("");
  const [longitude, setLongitude] = useState<number | "">("");
  const [mapPickerOpen, setMapPickerOpen] = useState(false);

  // Safe Zone fields
  const [safeName, setSafeName] = useState("");
  const [safePointType, setSafePointType] = useState<SafePointType>("EVACUATION_CENTER");
  const [contactPhone, setContactPhone] = useState("");

  // Warehouse fields
  const [warehouseName, setWarehouseName] = useState("");
  const [managerPhone, setManagerPhone] = useState("");

  // Hazard fields
  const [hazardType, setHazardType] = useState<HazardType>("FLOOD_DEEP");
  const [reporterPhone, setReporterPhone] = useState(userPhone);
  const [hazardRadiusMeters, setHazardRadiusMeters] = useState("");
  const [description, setDescription] = useState("");
  const [hazardImages, setHazardImages] = useState<File[]>([]);

  // Error
  const [formError, setFormError] = useState("");

  // Reset on open/close
  useEffect(() => {
    if (!open) {
      setStep(fixedCategory ? 2 : 1);
      setCategory(fixedCategory ?? "SAFE_ZONE");
      setAddress("");
      setLatitude("");
      setLongitude("");
      setMapPickerOpen(false);
      setSafeName("");
      setSafePointType("EVACUATION_CENTER");
      setContactPhone("");
      setWarehouseName("");
      setManagerPhone("");
      setHazardType("FLOOD_DEEP");
      setReporterPhone(userPhone);
      setHazardRadiusMeters("");
      setDescription("");
      setHazardImages([]);
      setFormError("");
    } else {
      if (fixedCategory) {
        setStep(2);
        setCategory(fixedCategory);
      }
      if (userPhone) {
        setReporterPhone((prev) => prev || userPhone);
      }
    }
  }, [open, fixedCategory, userPhone]);

  // Create mutations
  const warehouseMutation = useMutation({
    mutationFn: () =>
      createWarehouse({
        name: warehouseName,
        managerPhone: managerPhone || undefined,
        mapPoint: { address, latitude: latitude as number, longitude: longitude as number },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["strategic-points"] });
      queryClient.invalidateQueries({ queryKey: ["admin-warehouses"] });
      toast.success("Tạo kho cứu trợ thành công!");
      onClose();
    },
    onError: (err: Error) => setFormError(err.message || "Tạo kho thất bại"),
  });

  const safePointMutation = useMutation({
    mutationFn: () =>
      createSafePoint({
        name: safeName,
        safePointType,
        contactPhone: contactPhone || undefined,
        mapPoint: { address, latitude: latitude as number, longitude: longitude as number },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["strategic-points"] });
      toast.success("Tạo điểm an toàn thành công!");
      onClose();
    },
    onError: (err: Error) => setFormError(err.message || "Tạo điểm an toàn thất bại"),
  });

  const hazardMutation = useMutation({
    mutationFn: () => {
      const parsedRadius = hazardRadiusMeters.trim()
        ? Number(hazardRadiusMeters.trim())
        : undefined;
      return createHazardReport(
        {
          hazardType,
          reporterPhone: reporterPhone.trim(),
          radiusMeters: parsedRadius,
          description: description || undefined,
          address,
          latitude: latitude as number,
          longitude: longitude as number,
        },
        hazardImages,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["strategic-points"] });
      toast.success("Tạo báo cáo hiểm họa thành công!");
      onClose();
    },
    onError: (err: Error) => setFormError(err.message || "Tạo báo cáo hiểm họa thất bại"),
  });

  const isSubmitting =
    warehouseMutation.isPending || safePointMutation.isPending || hazardMutation.isPending;

  const handleSubmit = () => {
    setFormError("");
    if (!address.trim()) { setFormError("Vui lòng chọn vị trí trên bản đồ hoặc tìm kiếm địa chỉ"); return; }
    if (latitude === "" || longitude === "") { setFormError("Vui lòng chọn vị trí trên bản đồ"); return; }

    if (category === "WARE_HOUSE") {
      if (!warehouseName.trim()) { setFormError("Vui lòng nhập tên kho cứu trợ"); return; }
      warehouseMutation.mutate();
    } else if (category === "SAFE_ZONE") {
      if (!safeName.trim()) { setFormError("Vui lòng nhập tên điểm an toàn"); return; }
      safePointMutation.mutate();
    } else {
      if (!/^0\d{9}$/.test(reporterPhone.trim())) {
        setFormError("Vui lòng nhập số điện thoại liên hệ hợp lệ (10 chữ số bắt đầu bằng 0)");
        return;
      }
      if (hazardRadiusMeters.trim()) {
        const radiusNum = Number(hazardRadiusMeters.trim());
        if (!Number.isInteger(radiusNum) || radiusNum < 10 || radiusNum > 1000) {
          setFormError("Bán kính ảnh hưởng phải là số nguyên từ 10 đến 1000 mét");
          return;
        }
      }
      if (hazardImages.length === 0) {
        setFormError("Vui lòng đính kèm ít nhất 1 hình ảnh hiện trường");
        return;
      }
      hazardMutation.mutate();
    }
  };

  const categories: { value: PointCategory; label: string; desc: string; icon: React.ReactNode; color: string }[] = [
    {
      value: "SAFE_ZONE",
      label: "Điểm an toàn",
      desc: "Trung tâm sơ tán, trạm y tế, trại tạm, trạm cấp nước",
      icon: <FaShieldAlt size={22} />,
      color: "border-emerald-500 bg-emerald-50 text-emerald-700",
    },
    {
      value: "WARE_HOUSE",
      label: "Kho cứu trợ",
      desc: "Kho lưu trữ vật tư, trang thiết bị cứu trợ",
      icon: <FaWarehouse size={22} />,
      color: "border-cyan-500 bg-cyan-50 text-cyan-700",
    },
    {
      value: "HAZARD",
      label: "Điểm nguy hiểm",
      desc: "Cây đổ, sạt lở, ngập sâu, đứt đường điện",
      icon: <FaExclamationTriangle size={22} />,
      color: "border-amber-500 bg-amber-50 text-amber-700",
    },
  ];

  const hasPin = latitude !== "" && longitude !== "";

  const modalTitle =
    fixedCategory === "WARE_HOUSE"
      ? "Tạo kho cứu trợ mới"
      : fixedCategory === "SAFE_ZONE"
        ? "Tạo điểm an toàn mới"
        : fixedCategory === "HAZARD"
          ? "Tạo điểm nguy hiểm mới"
          : "Tạo điểm chiến lược mới";

  const submitLabel =
    fixedCategory === "WARE_HOUSE"
      ? "Tạo kho cứu trợ"
      : "Tạo điểm chiến lược";

  // ---------- Render ----------
  return (
    <>
      <Modal
        open={open}
        title={modalTitle}
        size="xl"
        onClose={() => {
          if (!mapPickerOpen) onClose();
        }}
      >
      {step === 1 && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-slate-500">
            Chọn loại điểm chiến lược bạn muốn tạo:
          </p>

          <div className="grid gap-3">
            {categories.map((cat) => (
              <Button variant="unstyled"
                key={cat.value}
                type="button"
                onClick={() => setCategory(cat.value)}
                className={`flex items-center gap-4 rounded-xl border-2 px-4 py-3.5 text-left transition-all hover:shadow-md ${
                  category === cat.value
                    ? `${cat.color} shadow-sm ring-1 ring-inset ring-black/5`
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                }`}
              >
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${
                  category === cat.value ? "bg-white/80" : "bg-slate-100"
                }`}>
                  {cat.icon}
                </div>
                <div>
                  <span className="font-semibold">{cat.label}</span>
                  <p className="mt-0.5 text-xs opacity-70">{cat.desc}</p>
                </div>
              </Button>
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <Button variant="primary" onClick={() => setStep(2)}>
              Tiếp tục
            </Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-4">
          {/* Back button */}
          {!fixedCategory && (
            <Button variant="unstyled"
              type="button"
              onClick={() => { setStep(1); setFormError(""); }}
              className="mb-1 inline-flex items-center gap-1 self-start text-xs font-semibold text-cyan-700 hover:underline"
            >
              ← Chọn lại loại điểm
            </Button>
          )}

          {/* Chọn vị trí: tìm nhanh địa chỉ hoặc mở bản đồ toàn màn hình */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-600">
              Vị trí &amp; địa chỉ <span className="text-rose-500">*</span>
            </label>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
              <PlaceSearchBox
                className="flex-1"
                value={address}
                onValueChange={(val) => {
                  setAddress(val);
                  if (!val.trim()) {
                    setLatitude("");
                    setLongitude("");
                  }
                }}
                onSelect={(place) => {
                  setAddress(place.address);
                  setLatitude(place.latitude);
                  setLongitude(place.longitude);
                  setFormError("");
                }}
                placeholder="Tìm địa chỉ nhanh hoặc bấm chọn trên bản đồ..."
              />

              <Button
                type="button"
                variant="outline"
                icon={<FaMapMarkedAlt size={13} className="text-cyan-700" />}
                onClick={() => setMapPickerOpen(true)}
                className="shrink-0"
              >
                {hasPin ? "Đổi trên bản đồ" : "Chọn trên bản đồ"}
              </Button>
            </div>

            {hasPin ? (
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <FaMapMarkerAlt size={11} className="shrink-0 text-cyan-700" />
                <span>
                  Tọa độ đã chọn:{" "}
                  <strong className="font-medium text-slate-800">
                    {(latitude as number).toFixed(6)},{" "}
                    {(longitude as number).toFixed(6)}
                  </strong>
                </span>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Gõ tên địa điểm để chọn nhanh, hoặc bấm &quot;Chọn trên bản đồ&quot; để mở bản đồ toàn màn hình tìm và ghim vị trí.
              </p>
            )}
          </div>

          {/* ===== Category-specific fields ===== */}
          {category === "SAFE_ZONE" && (
            <>
              <hr className="border-slate-100" />
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600">
                <FaShieldAlt size={12} />
                <span>Thông tin điểm an toàn</span>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Tên điểm <span className="text-rose-500">*</span>
                </label>
                <FormField
                  type="text"
                  value={safeName}
                  onChange={(e) => setSafeName(e.target.value)}
                  placeholder="VD: Trung tâm sơ tán Quận 9"
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Loại điểm an toàn <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.entries(safePointTypeLabel) as [SafePointType, string][]).map(([v, l]) => (
                    <Button variant="unstyled"
                      key={v}
                      type="button"
                      onClick={() => setSafePointType(v)}
                      className={`flex items-center gap-2.5 rounded-lg border-2 px-3 py-2 text-left text-sm transition-all ${
                        safePointType === v
                          ? "border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm ring-1 ring-inset ring-emerald-500/20"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
                        safePointType === v ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-500"
                      }`}>
                        {getSafePointIcon(v)}
                      </span>
                      <span className="font-medium leading-tight">{l}</span>
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Số điện thoại liên hệ
                </label>
                <FormField
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="VD: 0901234567"
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                />
              </div>
            </>
          )}

          {category === "WARE_HOUSE" && (
            <>
              <hr className="border-slate-100" />
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-600">
                <FaWarehouse size={12} />
                <span>Thông tin kho cứu trợ</span>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Tên kho <span className="text-rose-500">*</span>
                </label>
                <FormField
                  type="text"
                  value={warehouseName}
                  onChange={(e) => setWarehouseName(e.target.value)}
                  placeholder="VD: Kho cứu trợ trung tâm"
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  SĐT quản lý kho
                </label>
                <FormField
                  type="tel"
                  value={managerPhone}
                  onChange={(e) => setManagerPhone(e.target.value)}
                  placeholder="VD: 0901234567"
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                />
              </div>
            </>
          )}

          {category === "HAZARD" && (
            <>
              <hr className="border-slate-100" />
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-600">
                <FaExclamationTriangle size={12} />
                <span>Thông tin hiểm họa</span>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Loại hiểm họa <span className="text-rose-500">*</span>
                </label>
                <FormField as="select"
                  value={hazardType}
                  onChange={(e) => setHazardType(e.target.value as HazardType)}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                >
                  {(Object.entries(hazardTypeLabel) as [HazardType, string][]).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </FormField>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Số điện thoại liên hệ <span className="text-rose-500">*</span>
                </label>
                <FormField
                  type="tel"
                  maxLength={10}
                  value={reporterPhone}
                  onChange={(e) => setReporterPhone(e.target.value)}
                  placeholder="Nhập số điện thoại (10 chữ số)"
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Bán kính ảnh hưởng (mét) — mặc định {DEFAULT_HAZARD_RADIUS_METERS[hazardType]}m
                </label>
                <FormField
                  type="number"
                  min={10}
                  max={1000}
                  step={10}
                  value={hazardRadiusMeters}
                  onChange={(e) => setHazardRadiusMeters(e.target.value)}
                  placeholder={`Để trống dùng mặc định (${DEFAULT_HAZARD_RADIUS_METERS[hazardType]}m)`}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Mô tả tình huống
                </label>
                <FormField as="textarea"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mô tả chi tiết tình hình hiểm họa..."
                  rows={3}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600 resize-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Hình ảnh hiện trường (tối đa 5) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    const files = e.target.files ? Array.from(e.target.files).slice(0, 5) : [];
                    setHazardImages(files);
                  }}
                  className="w-full text-sm text-slate-500 file:mr-3 file:rounded-md file:border-0 file:bg-cyan-50 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-cyan-700 hover:file:bg-cyan-100"
                />
                {hazardImages.length > 0 && (
                  <p className="mt-1 text-xs text-slate-400">
                    Đã chọn {hazardImages.length} ảnh
                  </p>
                )}
              </div>
            </>
          )}

          {/* Error */}
          {formError && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
              Hủy
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Đang tạo..." : submitLabel}
            </Button>
          </div>
        </div>
      )}
      </Modal>

      <MapPickerModal
        open={mapPickerOpen}
        onClose={() => setMapPickerOpen(false)}
        mode="point"
        title="Chọn vị trí điểm chiến lược"
        pinType={category}
        enableRadiusPicker={category === "HAZARD"}
        initialRadiusMeters={
          hazardRadiusMeters.trim() ? Number(hazardRadiusMeters.trim()) : undefined
        }
        defaultRadiusMeters={DEFAULT_HAZARD_RADIUS_METERS[hazardType]}
        initialPoint={
          hasPin
            ? {
                latitude: latitude as number,
                longitude: longitude as number,
                address,
              }
            : null
        }
        onConfirmPoint={(result) => {
          setLatitude(result.latitude);
          setLongitude(result.longitude);
          setAddress(result.address);
          if (category === "HAZARD" && "radiusMeters" in result) {
            setHazardRadiusMeters(
              result.radiusMeters !== undefined ? String(result.radiusMeters) : "",
            );
          }
          setFormError("");
        }}
      />
    </>
  );
}

function getSafePointIcon(type: SafePointType): React.ReactNode {
  switch (type) {
    case "EVACUATION_CENTER": return <FaUniversity size={14} />;
    case "MEDICAL_STATION": return <FaHospital size={14} />;
    case "TEMPORARY_CAMP": return <FaCampground size={14} />;
    case "WATER_STATION": return <FaTint size={14} />;
    default: return null;
  }
}
