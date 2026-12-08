import { useState } from "react";
import {
  FaCampground,
  FaEdit,
  FaExclamationTriangle,
  FaExternalLinkAlt,
  FaHospital,
  FaMapMarkedAlt,
  FaMapMarkerAlt,
  FaShieldAlt,
  FaTint,
  FaWarehouse,
} from "react-icons/fa";

import AppImage from "@/components/ui/common/AppImage";
import Tag from "@/components/ui/common/Tag";
import Modal from "@/components/ui/common/Modal";
import DetailList, { DetailItem } from "@/components/ui/common/DetailList";
import MapPickerModal from "@/components/admin/MapPickerModal";
import WarehouseInventorySection from "@/components/admin/WarehouseInventorySection";
import { formatDateTime } from "@/helpers/dateHelper";
import {
  pointTypeLabel,
  safePointTypeLabel,
} from "@/contants/mapPointLables";
import type {
  MapPointDetailRes,
  PointType,
} from "@/types/mapPoint";
import Button from "@/components/ui/common/Button";
import { useCoordinatorZones } from "@/hooks/useCoordinatorZones";

export interface StrategicPointRow {
  key: string;
  id: string;
  name: string;
  address: string;
  phone: string;
  pointType: PointType;
  subTypeLabel?: string;
  status: string;
  statusTone: "success" | "danger" | "warning" | "default";
  raw: MapPointDetailRes;
}

export const getPointTypeIcon = (pointType: PointType, subType?: string) => {
  if (pointType === "WARE_HOUSE") {
    return <FaWarehouse className="text-cyan-600" size={16} />;
  }
  if (pointType === "HAZARD") {
    return <FaExclamationTriangle className="text-amber-600" size={16} />;
  }
  if (pointType === "SAFE_ZONE") {
    if (subType === "MEDICAL_STATION") {
      return <FaHospital className="text-rose-600" size={16} />;
    }
    if (subType === "WATER_STATION") {
      return <FaTint className="text-blue-600" size={16} />;
    }
    if (subType === "TEMPORARY_CAMP") {
      return <FaCampground className="text-amber-600" size={16} />;
    }
    return <FaShieldAlt className="text-emerald-600" size={16} />;
  }
  return <FaMapMarkerAlt className="text-slate-600" size={16} />;
};

interface StrategicPointDetailModalProps {
  open: boolean;
  onClose: () => void;
  point: StrategicPointRow | null;
  onEdit?: (point: MapPointDetailRes) => void;
}

export default function StrategicPointDetailModal({
  open,
  onClose,
  point,
  onEdit,
}: StrategicPointDetailModalProps) {
  const [mapViewOpen, setMapViewOpen] = useState(false);
  const { canManageInScope } = useCoordinatorZones();
  const canEditPoint = Boolean(
    onEdit && point && point.raw.pointType !== "SOS" && canManageInScope(point.raw.locationId),
  );

  const handleEdit = () => {
    if (!point) return;
    const pointToEdit = point.raw;
    setMapViewOpen(false);
    onClose();
    onEdit?.(pointToEdit);
  };

  return (
    <>
      <Modal
        open={open && Boolean(point)}
        title={point?.pointType === "WARE_HOUSE" ? `Quản lý kho: ${point.name}` : "Chi tiết điểm chiến lược"}
        size={point?.pointType === "WARE_HOUSE" ? "2xl" : "lg"}
        onClose={() => {
          if (!mapViewOpen) onClose();
        }}
      >
        {point && (
          <div className="flex flex-col gap-4">
            {/* Quick Badges */}
            <div className="flex flex-wrap items-center gap-2">
              <Tag tone="default">
                {point.subTypeLabel || pointTypeLabel[point.pointType]}
              </Tag>
              <Tag tone={point.statusTone}>{point.status}</Tag>
              {point.raw.pointType === "HAZARD" &&
                (point.raw.detail.resolveVoteCount ?? 0) > 0 && (
                  <Tag tone="warning">
                    {point.raw.detail.resolveVoteCount} lượt báo hết nguy hiểm
                  </Tag>
                )}
            </div>

            {/* Thông tin chi tiết dạng phẳng */}
            <DetailList columns={2} divided>
              {(point.raw.pointType === "WARE_HOUSE" ||
                point.raw.pointType === "SAFE_ZONE" ||
                point.raw.pointType === "HAZARD") && (
                <DetailItem
                  label={
                    point.raw.pointType === "WARE_HOUSE"
                      ? "Mã kho"
                      : point.raw.pointType === "SAFE_ZONE"
                        ? "Mã điểm an toàn"
                        : "Mã báo cáo nguy hiểm"
                  }
                  emptyText="Chưa có mã"
                >
                  {point.raw.detail.code ? (
                    <span className="select-all">{point.raw.detail.code}</span>
                  ) : null}
                </DetailItem>
              )}

              <DetailItem
                label={
                  point.pointType === "WARE_HOUSE"
                    ? "Tên kho cứu trợ"
                    : point.pointType === "SAFE_ZONE"
                      ? "Tên điểm an toàn"
                      : "Tên điểm / Hiểm họa"
                }
                value={point.name}
              />

              <DetailItem label="Địa chỉ" value={point.address} span={2} />

              <DetailItem label="Tọa độ" span={2}>
                <div className="flex flex-wrap items-center gap-3">
                  <span>
                    {point.raw.latitude.toFixed(5)}, {point.raw.longitude.toFixed(5)}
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
                  <a
                    href={`https://www.google.com/maps?q=${point.raw.latitude},${point.raw.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-cyan-700 hover:underline"
                  >
                    <span>Google Maps</span>
                    <FaExternalLinkAlt size={10} />
                  </a>
                </div>
              </DetailItem>

            <DetailItem
              label={
                point.pointType === "WARE_HOUSE"
                  ? "Số điện thoại thủ kho"
                  : "Số điện thoại liên hệ"
              }
              emptyText="Không có"
            >
              {point.phone && point.phone !== "-" ? (
                <a
                  href={`tel:${point.phone}`}
                  className="text-cyan-700 hover:underline"
                >
                  {point.phone}
                </a>
              ) : null}
            </DetailItem>

            {point.raw.pointType === "SAFE_ZONE" && (
              <>
                <DetailItem
                  label="Phân loại điểm an toàn"
                  value={safePointTypeLabel[point.raw.detail.safePointType]}
                />
                <DetailItem
                  label="Trạng thái hoạt động"
                  value={point.raw.detail.isActive ? "Hoạt động" : "Tạm dừng"}
                />
              </>
            )}

            {point.raw.pointType === "HAZARD" && (
              <>
                <DetailItem
                  label="Bán kính ảnh hưởng"
                  value={
                    point.raw.detail.radiusMeters != null
                      ? `${point.raw.detail.radiusMeters} m`
                      : undefined
                  }
                />
                <DetailItem
                  label="Cộng đồng báo hết nguy hiểm"
                  value={`${point.raw.detail.resolveVoteCount ?? 0} lượt xác nhận`}
                />
                <DetailItem
                  label="Mô tả tình hình hiểm họa"
                  value={point.raw.detail.description}
                  emptyText="Chưa có mô tả chi tiết."
                  span={2}
                />
              </>
            )}

            <DetailItem
              label="Thời gian tạo"
              value={
                point.raw.createdAt
                  ? formatDateTime(point.raw.createdAt)
                  : undefined
              }
            />
          </DetailList>

          {point.raw.pointType === "WARE_HOUSE" && (
            <WarehouseInventorySection
              warehouseId={point.id}
              warehouseName={point.name}
              readOnly
            />
          )}

          {point.raw.pointType === "HAZARD" &&
            point.raw.detail.imageUrls &&
            point.raw.detail.imageUrls.length > 0 && (
              <div className="border-t border-slate-100 pt-4">
                <span className="text-xs text-slate-500">
                  Hình ảnh hiện trường
                </span>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {point.raw.detail.imageUrls.map((url, i) => (
                    <AppImage
                      key={i}
                      src={url}
                      alt="Hiện trường"
                      variant="photo"
                      size="custom"
                      className="h-24 w-full rounded-lg"
                    />
                  ))}
                </div>
              </div>
            )}

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
            {canEditPoint && (
              <Button
                variant="primary"
                size="sm"
                icon={<FaEdit size={12} />}
                onClick={handleEdit}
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

      {point && (
        <MapPickerModal
          open={mapViewOpen}
          onClose={() => setMapViewOpen(false)}
          mode="view"
          title={`Vị trí: ${point.name}`}
          zoneName={point.address}
          viewMarkers={[
            {
              id: point.id,
              latitude: point.raw.latitude,
              longitude: point.raw.longitude,
              title: point.name,
              subtitle: point.subTypeLabel || pointTypeLabel[point.pointType],
              pointType: point.pointType,
              subType:
                point.raw.pointType === "SAFE_ZONE"
                  ? point.raw.detail.safePointType
                  : undefined,
              address: point.address,
              phone: point.phone,
              status: point.status,
            },
          ]}
        />
      )}
    </>
  );
}
