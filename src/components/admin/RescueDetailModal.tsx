import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { useQuery } from "@tanstack/react-query";
import {
  FaPhoneAlt,
  FaExternalLinkAlt,
  FaCopy,
  FaCheck,
  FaClock,
  FaAmbulance,
  FaMapMarkedAlt,
} from "react-icons/fa";

import Modal from "@/components/ui/common/Modal";
import Tag from "@/components/ui/common/Tag";
import DetailList, { DetailItem } from "@/components/ui/common/DetailList";
import MapPickerModal from "@/components/admin/MapPickerModal";
import type { GisMapMarker } from "@/components/admin/GisMap";
import { emergencyLevelLabel, requestSourceLabel } from "@/contants/mapPointLables";
import { formatDateTime } from "@/helpers/dateHelper";
import { getAssignmentsByRequestId } from "@/services/assignment";
import type { EmergencyLevel, MapPointDetailRes, RequestSource } from "@/types/mapPoint";
import Button from "@/components/ui/common/Button";
import { useCoordinatorZones } from "@/hooks/useCoordinatorZones";

export interface RescueRequestRow {
  key: string;
  id: string;
  code: string;
  address: string;
  latitude: number;
  longitude: number;
  createdAt: string;
  reporterPhone: string;
  content: string;
  emergencyLevel: EmergencyLevel;
  source: RequestSource;
  status: string;
  raw: MapPointDetailRes;
}

interface RescueDetailModalProps {
  open: boolean;
  onClose: () => void;
  rescue: RescueRequestRow | null;
  onAssign?: (rescue: RescueRequestRow) => void;
}

const assignmentStatusMeta: Record<
  string,
  { label: string; tone: "warning" | "info" | "success" | "danger" | "default" }
> = {
  ASSIGNED: { label: "Đã điều động", tone: "warning" },
  ACCEPTED: { label: "Đã tiếp nhận", tone: "info" },
  COMPLETED: { label: "Hoàn thành", tone: "success" },
  REJECTED: { label: "Từ chối", tone: "danger" },
  CANCELED: { label: "Đã hủy", tone: "default" },
};

export default function RescueDetailModal({
  open,
  onClose,
  rescue,
  onAssign,
}: RescueDetailModalProps) {
  const [copied, setCopied] = useState(false);
  const [showAllAssignments, setShowAllAssignments] = useState(false);
  const [mapViewOpen, setMapViewOpen] = useState(false);
  const { canManageInScope } = useCoordinatorZones();
  const canAssignRescue = Boolean(
    onAssign && rescue && canManageInScope(rescue.raw.locationId),
  );

  useEffect(() => {
    if (!open) {
      setShowAllAssignments(false);
      setMapViewOpen(false);
    }
  }, [open, rescue?.id]);

  // Fetch assignments for this rescue request
  const { data: assignments = [], isLoading: isLoadingAssignments } = useQuery({
    queryKey: ["rescue-assignments", rescue?.id],
    queryFn: () => (rescue?.id ? getAssignmentsByRequestId(rescue.id) : Promise.resolve([])),
    enabled: Boolean(open && rescue?.id),
    staleTime: 30 * 1000,
  });

  const displayedAssignments = showAllAssignments ? assignments : assignments.slice(0, 3);

  if (!rescue) return null;

  const handleCopyPhone = () => {
    if (!rescue.reporterPhone || rescue.reporterPhone === "-") return;
    navigator.clipboard.writeText(rescue.reporterPhone);
    setCopied(true);
    toast.success("Đã sao chép số điện thoại vào bộ nhớ tạm");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyCoordinates = () => {
    const coordStr = `${rescue.latitude}, ${rescue.longitude}`;
    navigator.clipboard.writeText(coordStr);
    toast.success("Đã sao chép tọa độ GPS");
  };

  const mapMarkers: GisMapMarker[] = [
    {
      id: rescue.id,
      latitude: rescue.latitude,
      longitude: rescue.longitude,
      title: `Cứu hộ: ${rescue.reporterPhone}`,
      subtitle: emergencyLevelLabel[rescue.emergencyLevel] || rescue.emergencyLevel,
      pointType: "SOS",
      status: "Chờ cứu hộ",
      statusTone: "danger",
      address: rescue.address,
      phone: rescue.reporterPhone,
    },
  ];

  const emergencyTone: Record<EmergencyLevel, "danger" | "warning" | "info"> = {
    HIGH: "danger",
    MEDIUM: "warning",
    LOW: "info",
  };

  return (
    <>
      <Modal
        open={open}
        onClose={() => {
          if (!mapViewOpen) onClose();
        }}
        title="Chi tiết yêu cầu cứu hộ khẩn cấp"
        size="2xl"
      >
      <div className="space-y-5">
        {/* Quick Badges */}
        <div className="flex flex-wrap items-center gap-2">
          <Tag tone={emergencyTone[rescue.emergencyLevel]}>
            {emergencyLevelLabel[rescue.emergencyLevel] || rescue.emergencyLevel}
          </Tag>
          <Tag tone="danger">Chờ tiếp nhận</Tag>
        </div>

        {/* Thông tin chi tiết yêu cầu dạng phẳng */}
        <DetailList columns={2} divided>
          <DetailItem label="Mã yêu cầu" emptyText="Chưa có mã">
            {rescue.code ? (
              <span className="select-all">{rescue.code}</span>
            ) : null}
          </DetailItem>

          <DetailItem
            label="Kênh tiếp nhận"
            value={requestSourceLabel[rescue.source] || rescue.source}
          />

          <DetailItem label="Số điện thoại báo tin" emptyText="Không có SĐT">
            {rescue.reporterPhone && rescue.reporterPhone !== "-" ? (
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`tel:${rescue.reporterPhone}`}
                  className="text-cyan-700 hover:underline"
                >
                  {rescue.reporterPhone}
                </a>
                <Button
                  variant="unstyled"
                  type="button"
                  onClick={handleCopyPhone}
                  title="Sao chép SĐT"
                  className="text-slate-400 hover:text-cyan-700"
                >
                  {copied ? (
                    <FaCheck size={11} className="text-emerald-600" />
                  ) : (
                    <FaCopy size={11} />
                  )}
                </Button>
                <a
                  href={`tel:${rescue.reporterPhone}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                >
                  <FaPhoneAlt size={10} />
                  <span>Gọi ngay</span>
                </a>
              </div>
            ) : null}
          </DetailItem>

          <DetailItem
            label="Thời gian tiếp nhận"
            value={formatDateTime(rescue.createdAt)}
          />

          <DetailItem
            label="Nội dung kêu cứu / Tình trạng thực địa"
            span={2}
            emptyText="Không có mô tả chi tiết."
          >
            {rescue.content ? (
              <p className="whitespace-pre-wrap leading-relaxed">
                {rescue.content}
              </p>
            ) : null}
          </DetailItem>

          <DetailItem
            label="Địa chỉ cứu nạn"
            value={rescue.address}
            emptyText="Chưa có địa chỉ cụ thể"
            span={2}
          />

          <DetailItem label="Tọa độ GPS" span={2}>
            <div className="flex flex-wrap items-center gap-3">
              <span>
                {rescue.latitude.toFixed(6)}, {rescue.longitude.toFixed(6)}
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
              <Button
                variant="unstyled"
                type="button"
                onClick={handleCopyCoordinates}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-cyan-700"
              >
                <FaCopy size={10} />
                <span>Sao chép tọa độ</span>
              </Button>
              <a
                href={`https://www.google.com/maps?q=${rescue.latitude},${rescue.longitude}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-cyan-700 hover:underline"
              >
                <FaExternalLinkAlt size={10} />
                <span>Google Maps</span>
              </a>
            </div>
          </DetailItem>
        </DetailList>

        {/* Danh sách phân công đội cứu hộ */}
        <div className="space-y-2 border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Đội cứu hộ phân công
              {assignments.length > 0 ? ` (${assignments.length})` : ""}
            </span>

            {assignments.length > 3 && (
              <Button variant="unstyled"
                type="button"
                onClick={() => setShowAllAssignments((prev) => !prev)}
                className="text-xs font-medium text-cyan-700 hover:text-cyan-800 hover:underline"
              >
                {showAllAssignments ? "Thu gọn" : `Xem tất cả (${assignments.length})`}
              </Button>
            )}
          </div>

          {isLoadingAssignments ? (
            <div className="py-3 text-xs text-slate-400">
              Đang tải danh sách đội cứu hộ phân công...
            </div>
          ) : displayedAssignments.length === 0 ? (
            <div className="flex items-center justify-between gap-2 text-sm text-slate-500">
              <span>Chưa có đội cứu hộ nào được phân công cho yêu cầu này.</span>
              {onAssign && canAssignRescue && (
                <Button variant="unstyled"
                  type="button"
                  onClick={() => {
                    onClose();
                    onAssign(rescue);
                  }}
                  className="text-xs font-medium text-rose-600 hover:text-rose-700 hover:underline"
                >
                  Điều phối ngay
                </Button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 rounded-md border border-slate-200 overflow-hidden">
              <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
                {displayedAssignments.map((assign) => {
                  const meta = assignmentStatusMeta[assign.status] || {
                    label: assign.status,
                    tone: "default",
                  };
                  return (
                    <div
                      key={assign.id}
                      className="flex items-center justify-between px-3.5 py-2.5 gap-3 text-xs"
                    >
                      <span className="font-medium text-slate-900 truncate">
                        {assign.assignedTeamName}
                      </span>

                      <div className="flex items-center gap-3 shrink-0">
                        <Tag tone={meta.tone}>{meta.label}</Tag>
                        <div className="flex items-center gap-1 text-slate-500 text-xs">
                          <FaClock size={11} className="text-slate-400" />
                          <span>{formatDateTime(assign.assignedAt)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {!showAllAssignments && assignments.length > 3 && (
                <div className="border-t border-slate-100 p-2 text-center">
                  <Button variant="unstyled"
                    type="button"
                    onClick={() => setShowAllAssignments(true)}
                    className="text-xs font-medium text-cyan-700 hover:text-cyan-800 hover:underline"
                  >
                    Xem tất cả ({assignments.length} phân công)
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <Button variant="outline" onClick={onClose}>
            Đóng
          </Button>
          {onAssign && canAssignRescue && (
            <Button
              variant="primary"
              icon={<FaAmbulance size={13} />}
              onClick={() => {
                setMapViewOpen(false);
                onClose();
                onAssign(rescue);
              }}
              className="bg-rose-600 hover:bg-rose-700 text-white border-rose-600 shadow-sm"
            >
              Điều phối cứu hộ
            </Button>
          )}
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${rescue.latitude},${rescue.longitude}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-sm font-medium text-sm h-9 px-4 bg-cyan-700 text-white hover:bg-cyan-800 transition-colors shadow-sm"
          >
            <FaExternalLinkAlt size={12} />
            <span>Chỉ đường tới vị trí</span>
          </a>
        </div>
      </div>
    </Modal>

      <MapPickerModal
        open={mapViewOpen}
        onClose={() => setMapViewOpen(false)}
        mode="view"
        title={`Vị trí cứu nạn: ${rescue.code || "Yêu cầu SOS"}`}
        zoneName={rescue.address || `${rescue.latitude.toFixed(6)}, ${rescue.longitude.toFixed(6)}`}
        viewMarkers={mapMarkers}
      />
    </>
  );
}
