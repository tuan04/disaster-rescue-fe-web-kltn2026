import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FaCheckCircle, FaMapMarkedAlt } from "react-icons/fa";

import Button from "@/components/ui/common/Button";
import Modal from "@/components/ui/common/Modal";
import MapPickerModal from "@/components/admin/MapPickerModal";
import { updateLocation } from "@/services/location";
import { getAllUsersPage } from "@/services/user";
import type {
  LocationPageResponse,
  LocationStatus,
  UpdateLocationRequest,
} from "@/types/location";
import { formatDate } from "@/helpers/dateHelper";
import FormField from "@/components/ui/common/FormField";

interface EditZoneModalProps {
  open: boolean;
  onClose: () => void;
  zone: LocationPageResponse | null;
}

export default function EditZoneModal({ open, onClose, zone }: EditZoneModalProps) {
  const queryClient = useQueryClient();

  // Form states - ONLY 5 editable fields: userId, name, radiusMeters, status, isActive
  const [name, setName] = useState("");
  const [userId, setUserId] = useState("");
  const [radiusMeters, setRadiusMeters] = useState(5000);
  const [status, setStatus] = useState<LocationStatus>("ACTIVE");
  const [isActive, setIsActive] = useState(true);
  const [mapViewOpen, setMapViewOpen] = useState(false);

  // Fetch coordinator users for manager dropdown
  const { data: usersPage, isLoading: isLoadingUsers } = useQuery({
    queryKey: ["coordinator-user-options"],
    queryFn: () => getAllUsersPage({ currentRoleInTeam: "COORDINATOR" }, 0, 100),
    staleTime: 5 * 60 * 1000,
    enabled: open,
  });

  const userOptions = useMemo(
    () => (usersPage?.content ?? []).filter((u) => !u.isDeleted),
    [usersPage],
  );

  // Sync state with incoming zone data
  useEffect(() => {
    if (zone) {
      setName(zone.name || "");
      setUserId(zone.userId || "");
      setRadiusMeters(zone.radiusMeters || 5000);
      setStatus(zone.status || "ACTIVE");
      setIsActive(zone.isActive !== undefined ? zone.isActive : true);
    }
  }, [zone]);

  const mutation = useMutation({
    mutationFn: (data: UpdateLocationRequest) => {
      if (!zone) throw new Error("Không tìm thấy thông tin khu vực");
      return updateLocation(zone.id, data);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["locations-pages"] });
      queryClient.invalidateQueries({ queryKey: ["locations"] });
      toast.success(`Cập nhật khu vực "${res.name}" thành công!`);
      onClose();
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Có lỗi xảy ra khi cập nhật khu vực";
      toast.error(msg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!zone) return;

    if (!name.trim()) {
      toast.error("Vui lòng nhập tên khu vực");
      return;
    }

    // Gửi đúng 5 trường cho phép chỉnh sửa: userId, name, radiusMeters, status, isActive
    const payload: UpdateLocationRequest = {
      name: name.trim(),
      userId: userId.trim() ? userId.trim() : null,
      radiusMeters: Number(radiusMeters) || 5000,
      status,
      isActive,
    };

    mutation.mutate(payload);
  };

  return (
    <>
      <Modal
        open={open && Boolean(zone)}
        title={zone ? `Chỉnh sửa khu vực: ${zone.name}` : "Chỉnh sửa khu vực"}
        size="xl"
        onClose={() => {
          if (!mapViewOpen) onClose();
        }}
      >
      {zone && (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Flat form grid: read-only metadata as disabled FormFields + editable fields */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              containerClassName="sm:col-span-2"
              label="Mã khu vực"
              labelClassName="text-xs font-semibold text-slate-700"
              fieldSize="sm"
              type="text"
              value={zone.code || "Chưa có mã"}
              disabled
            />

            <FormField
              label="Ngày tạo"
              labelClassName="text-xs font-semibold text-slate-700"
              fieldSize="sm"
              type="text"
              value={formatDate(zone.createdAt)}
              disabled
            />

            <FormField
              label="Cập nhật lần cuối"
              labelClassName="text-xs font-semibold text-slate-700"
              fieldSize="sm"
              type="text"
              value={formatDate(zone.modifiedAt)}
              disabled
            />

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tên khu vực điều phối <span className="text-danger">*</span>
              </label>
              <FormField
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nhập tên khu vực điều phối..."
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-text outline-none transition-colors focus:border-secondary focus:ring-1 focus:ring-secondary"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Người quản trị phụ trách
              </label>
              <FormField as="select"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                disabled={isLoadingUsers}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-text outline-none transition-colors focus:border-secondary focus:ring-1 focus:ring-secondary"
              >
                <option value="">-- Chưa gán quản trị viên --</option>
                {userOptions.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName} ({u.phone})
                  </option>
                ))}
                {userId && !userOptions.some((u) => u.id === userId) && (
                  <option value={userId}>
                    {zone.userName ? `${zone.userName} (Hiện tại)` : "Người quản trị hiện tại"}
                  </option>
                )}
              </FormField>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Bán kính ứng cứu (mét)
              </label>
              <FormField
                type="number"
                min={100}
                step={100}
                value={radiusMeters}
                onChange={(e) => setRadiusMeters(Number(e.target.value))}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-text outline-none transition-colors focus:border-secondary focus:ring-1 focus:ring-secondary"
              />
              <span className="mt-0.5 block text-[11px] text-slate-400">
                Tương đương:{" "}
                {radiusMeters >= 1000
                  ? `${(radiusMeters / 1000).toLocaleString()} km`
                  : `${radiusMeters.toLocaleString()} m`}
              </span>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Trạng thái vận hành
              </label>
              <FormField as="select"
                value={status}
                onChange={(e) => setStatus(e.target.value as LocationStatus)}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-text outline-none transition-colors focus:border-secondary focus:ring-1 focus:ring-secondary"
              >
                <option value="ACTIVE">Hoạt động bình thường</option>
                <option value="ISOLATE">Bị cô lập</option>
                <option value="OVERLOADED">Quá tải cứu hộ</option>
                <option value="DISABLED">Tạm ngưng vận hành</option>
              </FormField>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Kích hoạt hệ thống
              </label>
              <FormField as="select"
                value={isActive ? "TRUE" : "FALSE"}
                onChange={(e) => setIsActive(e.target.value === "TRUE")}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-text outline-none transition-colors focus:border-secondary focus:ring-1 focus:ring-secondary"
              >
                <option value="TRUE">Đang bật (Active)</option>
                <option value="FALSE">Tạm tắt (Inactive)</option>
              </FormField>
            </div>
          </div>

          {/* GIS Boundary link */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div>
              <span className="block text-xs font-semibold text-slate-700">
                Ranh giới GIS hiện tại
              </span>
              <p className="mt-0.5 text-xs text-slate-500">
                Ranh giới bản đồ của khu vực (không cho phép chỉnh sửa tại đây theo quy định điều phối).
              </p>
            </div>
            <Button
              type="button"
              variant="unstyled"
              onClick={() => setMapViewOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-700 hover:underline"
            >
              <FaMapMarkedAlt size={12} />
              <span>Xem trên bản đồ</span>
            </Button>
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={mutation.isPending}
            >
              Hủy
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={mutation.isPending}
              icon={mutation.isPending ? undefined : <FaCheckCircle size={13} />}
            >
              {mutation.isPending ? "Đang lưu..." : "Lưu thay đổi"}
            </Button>
          </div>
        </form>
      )}
      </Modal>

      {zone && (
        <MapPickerModal
          open={mapViewOpen}
          onClose={() => setMapViewOpen(false)}
          mode="view"
          title={`Ranh giới khu vực: ${zone.name}`}
          boundary={zone.boundary}
          zoneName={zone.name}
        />
      )}
    </>
  );
}
