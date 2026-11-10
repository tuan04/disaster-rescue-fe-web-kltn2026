import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import {
  FaExclamationTriangle,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaRedo,
  FaSave,
  FaTimes,
} from "react-icons/fa";
import toast from "react-hot-toast";

import { AdminButton } from "@/components/ui/admin/AdminUi";
import Modal from "@/components/ui/common/Modal";
import { getPlatformMeta } from "@/components/admin/SocialFeedDetailModal";
import { formatDateTime } from "@/helpers/dateHelper";
import { updateSocialFeed } from "@/services/socialFeed";
import type {
  EmergencyLevel,
  SocialRawFeed,
  UpdateSocialFeedRequest,
} from "@/types/socialFeed";

interface EditSocialFeedModalProps {
  open: boolean;
  feed: SocialRawFeed | null;
  onClose: () => void;
  onSuccess?: (updated: SocialRawFeed) => void;
}

interface EditSocialFeedContentProps {
  feed: SocialRawFeed;
  onClose: () => void;
  onSuccess?: (updated: SocialRawFeed) => void;
}

const PHONE_REGEX = /^0[35789][0-9]{8}$/;

const COMMON_INCIDENT_TYPES = [
  "Ngập lụt",
  "Sạt lở đất",
  "Mắc kẹt / Cô lập",
  "Thiếu lương thực / Nước uống",
  "Cần hỗ trợ y tế",
  "Sập nhà / Hư hỏng công trình",
];

function EditSocialFeedContent({
  feed,
  onClose,
  onSuccess,
}: EditSocialFeedContentProps) {
  const queryClient = useQueryClient();
  const extracted = feed.extractedData;

  // Form states initialized directly from feed
  const [content, setContent] = useState(
    extracted?.content || feed.rawContent || ""
  );
  const [reporterPhone, setReporterPhone] = useState(
    extracted?.reporterPhone ? String(extracted.reporterPhone) : ""
  );
  const [address, setAddress] = useState(extracted?.address || "");
  const [latitude, setLatitude] = useState<string>(
    extracted?.latitude !== undefined && extracted?.latitude !== null
      ? String(extracted.latitude)
      : ""
  );
  const [longitude, setLongitude] = useState<string>(
    extracted?.longitude !== undefined && extracted?.longitude !== null
      ? String(extracted.longitude)
      : ""
  );
  const [emergencyLevel, setEmergencyLevel] = useState<EmergencyLevel>(
    (extracted?.emergencyLevel as EmergencyLevel) || "MEDIUM"
  );
  const [incidentType, setIncidentType] = useState(
    extracted?.incidentType || ""
  );
  const [isEmergency, setIsEmergency] = useState(
    Boolean(extracted?.isEmergency)
  );
  const [showRawContent, setShowRawContent] = useState(false);

  // Validation error state
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});

  const mutation = useMutation({
    mutationFn: (payload: UpdateSocialFeedRequest) =>
      updateSocialFeed(feed.id, payload),
    onSuccess: (updatedFeed) => {
      queryClient.invalidateQueries({ queryKey: ["admin-social-feeds"] });
      toast.success("Cập nhật thông tin bài đăng thành công!");
      onSuccess?.(updatedFeed);
      onClose();
    },
    onError: (err: AxiosError<{ message?: string }>) => {
      const status = err?.response?.status;
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Có lỗi xảy ra khi cập nhật feed!";
      if (status === 409) {
        toast.error(
          "Feed đã bị thay đổi trạng thái hoặc không còn ở trạng thái chờ duyệt!"
        );
        queryClient.invalidateQueries({ queryKey: ["admin-social-feeds"] });
      } else {
        toast.error(msg);
      }
    },
  });

  const platformMeta = getPlatformMeta(feed.sourcePlatform);
  const PlatformIcon = platformMeta.icon;

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    // Validate content
    if (content.trim().length === 0) {
      errors.content = "Nội dung không được để trống hoặc chỉ chứa khoảng trắng";
    } else if (content.length > 1000) {
      errors.content = "Nội dung không được vượt quá 1000 ký tự";
    }

    // Validate reporterPhone
    const cleanPhone = reporterPhone.trim();
    if (cleanPhone && !PHONE_REGEX.test(cleanPhone)) {
      errors.reporterPhone =
        "Số điện thoại không hợp lệ (10 chữ số, bắt đầu bằng 03, 05, 07, 08, 09)";
    }

    // Validate address
    if (address.length > 1000) {
      errors.address = "Địa chỉ không được vượt quá 1000 ký tự";
    }

    // Validate incidentType
    if (incidentType.length > 100) {
      errors.incidentType = "Loại sự cố không được vượt quá 100 ký tự";
    }

    // Validate coordinates: both must be present or both empty
    const hasLat = latitude.trim() !== "";
    const hasLng = longitude.trim() !== "";

    if (hasLat !== hasLng) {
      errors.coordinates =
        "Phải nhập cả vĩ độ (Latitude) và kinh độ (Longitude)";
    } else if (hasLat && hasLng) {
      const latNum = Number(latitude);
      const lngNum = Number(longitude);

      if (isNaN(latNum) || !isFinite(latNum) || latNum < -90 || latNum > 90) {
        errors.latitude = "Vĩ độ phải là số hợp lệ từ -90.0 đến 90.0";
      }
      if (isNaN(lngNum) || !isFinite(lngNum) || lngNum < -180 || lngNum > 180) {
        errors.longitude = "Kinh độ phải là số hợp lệ từ -180.0 đến 180.0";
      }
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Vui lòng kiểm tra lại các trường dữ liệu bị lỗi!");
      return;
    }

    const payload: UpdateSocialFeedRequest = {
      content: content.trim(),
      emergencyLevel,
      isEmergency,
    };

    if (reporterPhone.trim()) {
      payload.reporterPhone = reporterPhone.trim();
    }

    if (address.trim()) {
      payload.address = address.trim();
    }

    if (incidentType.trim()) {
      payload.incidentType = incidentType.trim();
    }

    const hasLat = latitude.trim() !== "";
    const hasLng = longitude.trim() !== "";
    if (hasLat && hasLng) {
      payload.latitude = Number(latitude);
      payload.longitude = Number(longitude);
    }

    mutation.mutate(payload);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-sm text-slate-700">
      {/* Feed Summary Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${platformMeta.badgeClass}`}
          >
            <PlatformIcon size={13} className={platformMeta.color} />
            <span>{platformMeta.label}</span>
          </span>
          <span className="font-mono text-xs text-slate-500">
            ID: {feed.id.slice(0, 16)}...
          </span>
        </div>

        <span className="text-xs text-slate-400">
          Thu nhận: {formatDateTime(feed.receivedAt)}
        </span>
      </div>

      {/* Collapsible Original Post Reference */}
      <div className="rounded-md border border-slate-200 bg-slate-50/50 p-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-600">
            Đối chiếu: Bài viết gốc từ mạng xã hội
          </span>
          <button
            type="button"
            onClick={() => setShowRawContent((prev) => !prev)}
            className="text-xs font-medium text-cyan-700 hover:underline"
          >
            {showRawContent ? "Ẩn nội dung gốc" : "Xem nội dung gốc"}
          </button>
        </div>
        {showRawContent && (
          <div className="mt-2 max-h-36 overflow-y-auto rounded border border-slate-200 bg-white p-2.5 text-xs text-slate-800">
            <p className="whitespace-pre-line leading-relaxed">{feed.rawContent}</p>
          </div>
        )}
      </div>

      {/* Field: Content */}
      <div>
        <div className="mb-1 flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-700">
            Nội dung cứu hộ / Tóm tắt sự cố <span className="text-rose-500">*</span>
          </label>
          <span
            className={`text-[11px] ${
              content.length > 1000 ? "font-bold text-rose-500" : "text-slate-400"
            }`}
          >
            {content.length}/1000 ký tự
          </span>
        </div>
        <textarea
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Mô tả sự cố, số người cần cứu, tình trạng..."
          className={`w-full rounded-md border bg-white p-2.5 text-sm outline-none transition-colors focus:ring-1 ${
            validationErrors.content
              ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500"
              : "border-slate-300 focus:border-cyan-600 focus:ring-cyan-600"
          }`}
        />
        {validationErrors.content && (
          <p className="mt-1 text-xs text-rose-500">{validationErrors.content}</p>
        )}
      </div>

      {/* Field: Incident Type & Emergency Level */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Loại sự cố
          </label>
          <input
            type="text"
            value={incidentType}
            onChange={(e) => setIncidentType(e.target.value)}
            placeholder="VD: Ngập lụt, Sạt lở đất..."
            className={`h-9 w-full rounded-md border bg-white px-3 text-sm outline-none transition-colors focus:ring-1 ${
              validationErrors.incidentType
                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500"
                : "border-slate-300 focus:border-cyan-600 focus:ring-cyan-600"
            }`}
          />
          {validationErrors.incidentType && (
            <p className="mt-1 text-xs text-rose-500">
              {validationErrors.incidentType}
            </p>
          )}

          {/* Quick Suggestions Chips */}
          <div className="mt-1.5 flex flex-wrap gap-1">
            {COMMON_INCIDENT_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setIncidentType(type)}
                className={`rounded border px-1.5 py-0.5 text-[10px] transition-colors ${
                  incidentType === type
                    ? "border-cyan-600 bg-cyan-50 font-semibold text-cyan-700"
                    : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Mức độ khẩn cấp (Emergency Level)
          </label>
          <select
            value={emergencyLevel}
            onChange={(e) => setEmergencyLevel(e.target.value as EmergencyLevel)}
            className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
          >
            <option value="HIGH">HIGH - Khẩn cấp cao (Nguy hiểm tính mạng)</option>
            <option value="MEDIUM">MEDIUM - Trung bình (Cần tiếp tế / sơ tán)</option>
            <option value="LOW">LOW - Thấp (Cảnh báo / Theo dõi)</option>
          </select>

          <div className="mt-3 flex items-center gap-2">
            <input
              type="checkbox"
              id="isEmergencyCheck"
              checked={isEmergency}
              onChange={(e) => setIsEmergency(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
            />
            <label
              htmlFor="isEmergencyCheck"
              className="cursor-pointer text-xs font-semibold text-rose-700 flex items-center gap-1"
            >
              <FaExclamationTriangle size={11} />
              Đánh dấu là Sự cố khẩn cấp (Cần ứng cứu ngay)
            </label>
          </div>
        </div>
      </div>

      {/* Field: Phone & Address */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Số điện thoại người báo
          </label>
          <div className="relative">
            <input
              type="tel"
              value={reporterPhone}
              onChange={(e) => setReporterPhone(e.target.value)}
              placeholder="VD: 0912345678"
              className={`h-9 w-full rounded-md border bg-white pl-8 pr-3 text-sm outline-none transition-colors focus:ring-1 ${
                validationErrors.reporterPhone
                  ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500"
                  : "border-slate-300 focus:border-cyan-600 focus:ring-cyan-600"
              }`}
            />
            <FaPhoneAlt
              size={11}
              className="pointer-events-none absolute left-2.5 top-3 text-slate-400"
            />
          </div>
          {validationErrors.reporterPhone && (
            <p className="mt-1 text-xs text-rose-500">
              {validationErrors.reporterPhone}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Địa chỉ / Vị trí xảy ra sự cố
          </label>
          <div className="relative">
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="VD: Xã Tân Lập, Huyện Lạc Thủy, Hòa Bình..."
              className={`h-9 w-full rounded-md border bg-white pl-8 pr-3 text-sm outline-none transition-colors focus:ring-1 ${
                validationErrors.address
                  ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500"
                  : "border-slate-300 focus:border-cyan-600 focus:ring-cyan-600"
              }`}
            />
            <FaMapMarkerAlt
              size={12}
              className="pointer-events-none absolute left-2.5 top-2.5 text-rose-500"
            />
          </div>
          {validationErrors.address && (
            <p className="mt-1 text-xs text-rose-500">
              {validationErrors.address}
            </p>
          )}
        </div>
      </div>

      {/* Field: Coordinates (Latitude & Longitude) */}
      <div className="rounded-md border border-slate-200 bg-slate-50/60 p-3">
        <div className="mb-2 flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <FaMapMarkerAlt size={11} className="text-cyan-700" />
            Tọa độ GPS (Vĩ độ - Latitude & Kinh độ - Longitude)
          </label>
          {latitude && longitude && (
            <a
              href={`https://maps.google.com/?q=${latitude},${longitude}`}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-medium text-cyan-700 hover:underline"
            >
              Kiểm tra trên bản đồ Google
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <span className="mb-1 block text-[11px] text-slate-500">
              Vĩ độ (Latitude, -90.0 đến 90.0)
            </span>
            <input
              type="number"
              step="any"
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
              placeholder="VD: 20.842742"
              className={`h-9 w-full rounded-md border bg-white px-3 font-mono text-sm outline-none transition-colors focus:ring-1 ${
                validationErrors.latitude || validationErrors.coordinates
                  ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500"
                  : "border-slate-300 focus:border-cyan-600 focus:ring-cyan-600"
              }`}
            />
            {validationErrors.latitude && (
              <p className="mt-1 text-xs text-rose-500">
                {validationErrors.latitude}
              </p>
            )}
          </div>

          <div>
            <span className="mb-1 block text-[11px] text-slate-500">
              Kinh độ (Longitude, -180.0 đến 180.0)
            </span>
            <input
              type="number"
              step="any"
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
              placeholder="VD: 105.783452"
              className={`h-9 w-full rounded-md border bg-white px-3 font-mono text-sm outline-none transition-colors focus:ring-1 ${
                validationErrors.longitude || validationErrors.coordinates
                  ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500"
                  : "border-slate-300 focus:border-cyan-600 focus:ring-cyan-600"
              }`}
            />
            {validationErrors.longitude && (
              <p className="mt-1 text-xs text-rose-500">
                {validationErrors.longitude}
              </p>
            )}
          </div>
        </div>

        {validationErrors.coordinates && (
          <p className="mt-1 text-xs text-rose-500">
            {validationErrors.coordinates}
          </p>
        )}
      </div>

      {/* Form Actions */}
      <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
        <AdminButton
          variant="outline"
          size="md"
          onClick={onClose}
          disabled={mutation.isPending}
          icon={<FaTimes size={12} />}
        >
          Hủy
        </AdminButton>

        <AdminButton
          type="submit"
          variant="primary"
          size="md"
          disabled={mutation.isPending}
          icon={
            mutation.isPending ? (
              <FaRedo className="animate-spin" size={13} />
            ) : (
              <FaSave size={13} />
            )
          }
        >
          {mutation.isPending ? "Đang lưu..." : "Lưu thay đổi"}
        </AdminButton>
      </div>
    </form>
  );
}

export default function EditSocialFeedModal({
  open,
  feed,
  onClose,
  onSuccess,
}: EditSocialFeedModalProps) {
  if (!open || !feed) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Chỉnh sửa thông tin bài đăng MXH"
      size="2xl"
    >
      <EditSocialFeedContent
        key={feed.id}
        feed={feed}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    </Modal>
  );
}
