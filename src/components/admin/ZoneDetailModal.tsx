import { FaEdit } from "react-icons/fa";
import { useQuery } from "@tanstack/react-query";
import { getUserNames } from "@/services/user";

import Tag from "@/components/ui/common/Tag";
import Modal from "@/components/ui/common/Modal";
import GisBoundaryMap from "@/components/admin/GisMap";
import { formatDate } from "@/helpers/dateHelper";
import { locationStatusMeta, type LocationPageResponse } from "@/types/location";
import Button from "@/components/ui/common/Button";

interface ZoneDetailModalProps {
  open: boolean;
  onClose: () => void;
  zone: LocationPageResponse | null;
  onEdit?: (zone: LocationPageResponse) => void;
}

export default function ZoneDetailModal({
  open,
  onClose,
  zone,
  onEdit,
}: ZoneDetailModalProps) {
  const managers = useQuery({
    queryKey: ["user-names"],
    queryFn: getUserNames,
    enabled: open && !!zone?.userId,
    staleTime: 5 * 60 * 1000,
  });
  const managerCode = managers.data?.find(user => user.id === zone?.userId)?.code;

  return (
    <Modal
      open={open}
      title={zone ? `Chi tiết khu vực: ${zone.name}` : "Chi tiết khu vực"}
      size="2xl"
      onClose={onClose}
    >
      {zone && (
        <div className="space-y-5">
          {/* Quick Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <Tag tone={locationStatusMeta[zone.status]?.tone || "default"}>
              {locationStatusMeta[zone.status]?.label || zone.status}
            </Tag>
            <Tag tone={zone.isActive ? "success" : "default"}>
              {zone.isActive ? "Đang bật" : "Tạm tắt"}
            </Tag>
            {zone.radiusMeters && (
              <Tag tone="default">
                Bán kính: {zone.radiusMeters.toLocaleString()} m
              </Tag>
            )}
          </div>

          {/* Information Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-lg bg-slate-50 p-4 border border-slate-200/60 text-sm">
            <div>
              <span className="text-xs text-slate-400 block">Mã khu vực</span>
              <span className="font-mono text-xs text-slate-700 select-all">
                {zone.code || "Chưa có mã"}
              </span>
            </div>

            <div>
              <span className="text-xs text-slate-400 block">Tên khu vực</span>
              <span className="font-medium text-text">{zone.name}</span>
            </div>

            <div>
              <span className="text-xs text-slate-400 block">Người quản trị</span>
              <span className="font-medium text-text">
                {zone.userName || "Chưa có thông tin"}
              </span>
              {zone.userId && (
                <span className="block font-mono text-[11px] text-slate-400 select-all">
                  Mã người dùng: {managerCode || (managers.isPending ? "Đang tải…" : "Chưa có mã")}
                </span>
              )}
            </div>

            <div>
              <span className="text-xs text-slate-400 block">Số điện thoại</span>
              <span className="font-medium text-text">
                {zone.userPhone || "Chưa có thông tin"}
              </span>
            </div>

            <div>
              <span className="text-xs text-slate-400 block">Thời gian tạo</span>
              <span className="text-xs text-slate-600">{formatDate(zone.createdAt)}</span>
            </div>

            <div>
              <span className="text-xs text-slate-400 block">Lần cập nhật cuối</span>
              <span className="text-xs text-slate-600">{formatDate(zone.modifiedAt)}</span>
            </div>
          </div>

          {/* GIS Boundary Map */}
          <div>
            <GisBoundaryMap
              boundary={zone.boundary}
              readOnly={true}
              zoneName={zone.name}
              height={320}
              autoFit={true}
            />
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            {onEdit && (
              <Button
                variant="primary"
                size="sm"
                icon={<FaEdit size={12} />}
                onClick={() => {
                  onClose();
                  onEdit(zone);
                }}
              >
                Chỉnh sửa
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
            >
              Đóng
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
