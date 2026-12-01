import { useState } from "react";
import { FaEdit, FaMapMarkedAlt } from "react-icons/fa";
import { useQuery } from "@tanstack/react-query";
import { getUserNames } from "@/services/user";

import Tag from "@/components/ui/common/Tag";
import Modal from "@/components/ui/common/Modal";
import DetailList, { DetailItem } from "@/components/ui/common/DetailList";
import MapPickerModal from "@/components/admin/MapPickerModal";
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
  const [mapViewOpen, setMapViewOpen] = useState(false);

  const managers = useQuery({
    queryKey: ["user-names"],
    queryFn: getUserNames,
    enabled: open && !!zone?.userId,
    staleTime: 5 * 60 * 1000,
  });
  const managerCode = managers.data?.find(user => user.id === zone?.userId)?.code;
  const vertexCount = Array.isArray(zone?.boundary?.coordinates?.[0])
    ? Math.max(0, zone.boundary.coordinates[0].length - 1)
    : 0;

  return (
    <>
      <Modal
        open={open}
        title={zone ? `Chi tiết khu vực: ${zone.name}` : "Chi tiết khu vực"}
        size="xl"
        onClose={() => {
          if (!mapViewOpen) onClose();
        }}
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
          <DetailList columns={2} divided>
            <DetailItem label="Mã khu vực" emptyText="Chưa có mã">
              {zone.code ? (
                <span className="select-all">{zone.code}</span>
              ) : null}
            </DetailItem>

            <DetailItem label="Tên khu vực" value={zone.name} />

            <DetailItem label="Người quản trị" emptyText="Chưa có thông tin">
              {zone.userName || zone.userId ? (
                <div>
                  <div>{zone.userName || "Chưa có thông tin"}</div>
                  {zone.userId && (
                    <div className="mt-0.5 text-xs text-slate-400 select-all">
                      Mã người dùng:{" "}
                      {managerCode ||
                        (managers.isPending ? "Đang tải…" : "Chưa có mã")}
                    </div>
                  )}
                </div>
              ) : null}
            </DetailItem>

            <DetailItem
              label="Số điện thoại"
              value={zone.userPhone}
              emptyText="Chưa có thông tin"
            />

            <DetailItem label="Thời gian tạo" value={formatDate(zone.createdAt)} />

            <DetailItem
              label="Lần cập nhật cuối"
              value={formatDate(zone.modifiedAt)}
            />

            <DetailItem label="Ranh giới bản đồ (GIS)" span={2}>
              <div className="flex flex-wrap items-center gap-3">
                <span>
                  {vertexCount >= 3
                    ? `Đa giác gồm ${vertexCount} đỉnh tọa độ`
                    : "Chưa có đa giác ranh giới"}
                </span>
                <Button
                  variant="unstyled"
                  type="button"
                  onClick={() => setMapViewOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-cyan-700 hover:underline"
                >
                  <FaMapMarkedAlt size={11} />
                  <span>Xem trên bản đồ</span>
                </Button>
              </div>
            </DetailItem>
          </DetailList>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            {onEdit && (
              <Button
                variant="primary"
                size="sm"
                icon={<FaEdit size={12} />}
                onClick={() => {
                  setMapViewOpen(false);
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
