import { useState, useMemo } from "react";
import toast from "react-hot-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FaCheckCircle, FaDrawPolygon, FaTrash } from "react-icons/fa";

import Button from "@/components/ui/common/Button";
import Modal from "@/components/ui/common/Modal";
import MapPickerModal from "@/components/admin/MapPickerModal";
import { createLocation } from "@/services/location";
import { getAllUsersPage } from "@/services/user";
import type {
  CreateLocationRequest,
  GeoJsonPolygon,
  LocationStatus,
} from "@/types/location";
import FormField from "@/components/ui/common/FormField";

interface CreateZoneModalProps {
  open: boolean;
  onClose: () => void;
}

export default function CreateZoneModal({ open, onClose }: CreateZoneModalProps) {
  const queryClient = useQueryClient();

  // Form states
  const [name, setName] = useState("");
  const [userId, setUserId] = useState("");
  const [radiusMeters, setRadiusMeters] = useState(5000);
  const [status, setStatus] = useState<LocationStatus>("ACTIVE");
  const [isActive, setIsActive] = useState(true);

  // Polygon points state: Leaflet [lat, lng][]
  const [polygonPoints, setPolygonPoints] = useState<[number, number][]>([]);
  const [mapPickerOpen, setMapPickerOpen] = useState(false);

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

  const resetForm = () => {
    setName("");
    setUserId("");
    setRadiusMeters(5000);
    setStatus("ACTIVE");
    setIsActive(true);
    setPolygonPoints([]);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  // Convert polygonPoints to GeoJSON boundary (if >= 3 points)
  const boundaryGeoJson: GeoJsonPolygon | null = useMemo(() => {
    if (polygonPoints.length < 3) return null;

    // GeoJSON format: [lng, lat]
    const ring: [number, number][] = polygonPoints.map(([lat, lng]) => [lng, lat]);

    // Ensure ring is closed
    const first = ring[0];
    const last = ring[ring.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) {
      ring.push([first[0], first[1]]);
    }

    return {
      type: "Polygon",
      coordinates: [ring],
    };
  }, [polygonPoints]);

  const mutation = useMutation({
    mutationFn: (data: CreateLocationRequest) => createLocation(data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["locations-pages"] });
      queryClient.invalidateQueries({ queryKey: ["locations"] });
      toast.success(`Tạo khu vực "${res.name}" thành công!`);
      handleClose();
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Có lỗi xảy ra khi tạo khu vực";
      toast.error(msg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Vui lòng nhập tên khu vực");
      return;
    }

    if (polygonPoints.length < 3) {
      toast.error("Vui lòng khoanh vùng ranh giới trên bản đồ (tối thiểu 3 điểm)");
      return;
    }

    const payload: CreateLocationRequest = {
      name: name.trim(),
      userId: userId.trim() ? userId.trim() : null,
      radiusMeters: Number(radiusMeters) || 5000,
      status,
      isActive,
      boundary: boundaryGeoJson,
    };

    mutation.mutate(payload);
  };

  return (
    <>
      <Modal
        open={open}
        title="Tạo mới khu vực điều phối"
        size="xl"
        onClose={() => {
          if (!mapPickerOpen) handleClose();
        }}
      >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Basic Information */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Tên khu vực điều phối <span className="text-danger">*</span>
            </label>
            <div className="relative">
              <FormField
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Khu vực Quận 1, Khu vực TP Thủ Đức..."
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-text outline-none transition-colors focus:border-secondary focus:ring-1 focus:ring-secondary"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Người quản trị phụ trách
            </label>
            <div className="relative">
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
              </FormField>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Bán kính ứng cứu (mét)
            </label>
            <div className="relative">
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

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Kích hoạt hệ thống
            </label>
            <FormField as="select"
              value={isActive ? "TRUE" : "FALSE"}
              onChange={(e) => setIsActive(e.target.value === "TRUE")}
              className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-text outline-none transition-colors focus:border-secondary focus:ring-1 focus:ring-secondary"
            >
              <option value="TRUE">Đang bật</option>
              <option value="FALSE">Tạm tắt</option>
            </FormField>
          </div>
        </div>

        {/* GIS Boundary Map Picker Trigger */}
        <div className="flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="block text-xs font-semibold text-slate-700">
              Ranh giới khu vực (GIS) <span className="text-danger">*</span>
            </span>
            <p className="mt-0.5 text-xs text-slate-500">
              {polygonPoints.length >= 3
                ? `Đã thiết lập đa giác gồm ${polygonPoints.length} đỉnh tọa độ.`
                : polygonPoints.length > 0
                  ? `Đang có ${polygonPoints.length} đỉnh (cần ít nhất 3 đỉnh để tạo đa giác).`
                  : "Chưa vẽ ranh giới. Mở bản đồ để tìm khu vực và khoanh vùng."}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {polygonPoints.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-danger hover:bg-red-50"
                icon={<FaTrash size={11} />}
                onClick={() => setPolygonPoints([])}
              >
                Xóa vùng
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={<FaDrawPolygon size={13} className="text-cyan-700" />}
              onClick={() => setMapPickerOpen(true)}
            >
              {polygonPoints.length > 0
                ? "Chỉnh sửa ranh giới"
                : "Vẽ ranh giới trên bản đồ"}
            </Button>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClose}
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
            {mutation.isPending ? "Đang tạo..." : "Tạo khu vực"}
          </Button>
        </div>
      </form>
      </Modal>

      <MapPickerModal
        open={mapPickerOpen}
        onClose={() => setMapPickerOpen(false)}
        mode="polygon"
        title="Vẽ ranh giới khu vực trên bản đồ"
        initialPolygon={polygonPoints}
        onConfirmPolygon={(points) => setPolygonPoints(points)}
      />
    </>
  );
}
