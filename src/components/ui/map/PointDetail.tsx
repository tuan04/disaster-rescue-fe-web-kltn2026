import {
  emergencyLevelLabel,
  hazardTypeLabel,
  pointTypeLabel,
  rescueStatusLabel,
  safePointTypeLabel,
} from "@/contants/mapPointLables";
import type { EmergencyLevel, MapPointDetailRes } from "@/types/mapPoint";
import { formatDateTime } from "@/utils/date";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { useSelector } from "react-redux";
import AppImage from "@/components/ui/common/AppImage";
import Button from "@/components/ui/common/Button";
import Tag, { type TagTone } from "@/components/ui/common/Tag";
import { resolveHazardReport, voteHazardResolved } from "@/services/dispatch";
import type { RootState } from "@/store/store";
import { useCoordinatorZones } from "@/hooks/useCoordinatorZones";

interface PointDetailProps {
  point: MapPointDetailRes | null;
  loading?: boolean;
  error?: Error | null;
  className?: string;
}

const emergencyLevelTone: Record<EmergencyLevel, TagTone> = {
  LOW: "success",
  MEDIUM: "warning",
  HIGH: "danger",
};

const getGoogleMapsDirectionsUrl = (latitude: number, longitude: number) =>
  `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;

export default function PointDetail({
  point,
  loading = false,
  error = null,
  className = "",
}: PointDetailProps) {
  const queryClient = useQueryClient();
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const { isCoordinator, canManageInScope } = useCoordinatorZones();
  const canManageHazard =
    isAuthenticated &&
    (user?.role === "ADMIN" || user?.role === "COORDINATOR") &&
    canManageInScope(point?.locationId);
  const [voteFeedback, setVoteFeedback] = useState<{
    text: string;
    isError?: boolean;
  } | null>(null);

  useEffect(() => {
    setVoteFeedback(null);
  }, [point?.id]);

  const voteMutation = useMutation({
    mutationFn: (hazardId: string) => voteHazardResolved(hazardId),
    onSuccess: (updatedHazard, hazardId) => {
      queryClient.setQueryData<MapPointDetailRes>(
        ["mapPointDetail", hazardId],
        (prev) => {
          if (!prev || prev.pointType !== "HAZARD") return prev;
          return {
            ...prev,
            detail: {
              ...prev.detail,
              ...updatedHazard,
              hasVotedResolved: true,
            },
          };
        },
      );
      void queryClient.invalidateQueries({ queryKey: ["mapPointDetail", hazardId] });
      void queryClient.invalidateQueries({ queryKey: ["strategic-points"] });
      setVoteFeedback({ text: "Đã ghi nhận! Điều phối viên sẽ sớm xác minh." });
    },
    onError: (err) => {
      setVoteFeedback({
        text: err instanceof Error ? err.message : "Không thể gửi xác nhận. Vui lòng thử lại.",
        isError: true,
      });
    },
  });

  const resolveMutation = useMutation({
    mutationFn: (hazardId: string) => resolveHazardReport(hazardId),
    onSuccess: (updatedHazard, hazardId) => {
      queryClient.setQueryData<MapPointDetailRes>(
        ["mapPointDetail", hazardId],
        (prev) => {
          if (!prev || prev.pointType !== "HAZARD") return prev;
          return {
            ...prev,
            detail: {
              ...prev.detail,
              ...updatedHazard,
            },
          };
        },
      );
      void queryClient.invalidateQueries({ queryKey: ["mapPoints"] });
      void queryClient.invalidateQueries({ queryKey: ["mapPointDetail", hazardId] });
      void queryClient.invalidateQueries({ queryKey: ["strategic-points"] });
      setVoteFeedback({ text: "Đã đánh dấu điểm nguy hiểm được khắc phục." });
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ||
        (err instanceof Error ? err.message : null) ||
        "Không thể cập nhật trạng thái điểm nguy hiểm.";
      setVoteFeedback({ text: msg, isError: true });
    },
  });

  const renderDetail = () => {
    if (loading) {
      return (
        <p className="text-sm text-slate-500">Đang tải thông tin điểm...</p>
      );
    }

    if (error) {
      return (
        <p className="text-sm font-medium text-red-600">
          Không tải được thông tin điểm.
        </p>
      );
    }

    if (!point) {
      return <p className="text-sm text-slate-500">Đang chờ dữ liệu...</p>;
    }

    switch (point.pointType) {
      case "SOS":
        return (
          <div>
            <DetailRow
              label="Số điện thoại"
              value={point.detail.reporterPhone}
            />
            <DetailRow label="Nội dung" value={point.detail.content} />
            <DetailRow
              label="Mức khẩn cấp"
              value={
                <EmergencyLevelBadge level={point.detail.emergencyLevel} />
              }
            />
            <DetailRow
              label="Trạng thái"
              value={rescueStatusLabel[point.detail.status]}
            />
            <AddressRow point={point} />
            <DetailRow
              label="Ngày đăng"
              value={formatDateTime(point.createdAt)}
            />
            <DetailRow label="Nguồn" value={point.detail.source} />
          </div>
        );

      case "HAZARD":
        return (
          <div>
            <DetailRow
              label="Loại nguy hiểm"
              value={hazardTypeLabel[point.detail.hazardType]}
            />
            <DetailRow label="Mô tả" value={point.detail.description} />
            <AddressRow point={point} />
            <DetailRow
              label="Ngày đăng"
              value={formatDateTime(point.createdAt)}
            />
            <DetailRow
              label="Bán kính ảnh hưởng"
              value={
                point.detail.radiusMeters != null
                  ? `${point.detail.radiusMeters} m`
                  : undefined
              }
            />
            <DetailRow
              label="Báo hết nguy hiểm"
              value={`${point.detail.resolveVoteCount ?? 0} lượt từ cộng đồng`}
            />

            {point.detail.imageUrls && point.detail.imageUrls.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-500">Hình ảnh</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {point.detail.imageUrls.map((imageUrl) => (
                    <AppImage
                      key={imageUrl}
                      src={imageUrl}
                      alt="Minh họa điểm nguy hiểm"
                      variant="photo"
                      size="custom"
                      className="aspect-square w-full rounded"
                    />
                  ))}
                </div>
              </div>
            )}

            {point.detail.status === "ACTIVE" && (
              <div className="mt-2.5 border-t border-slate-100 pt-2">
                {canManageHazard ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    className="w-full text-xs"
                    disabled={resolveMutation.isPending}
                    onClick={() => {
                      if (!window.confirm("Xác nhận điểm nguy hiểm này đã được khắc phục?")) {
                        return;
                      }
                      setVoteFeedback(null);
                      resolveMutation.mutate(point.id);
                    }}
                  >
                    {resolveMutation.isPending
                      ? "Đang cập nhật..."
                      : "Đánh dấu đã khắc phục"}
                  </Button>
                ) : isCoordinator ? (
                  <p className="text-[11px] font-medium text-slate-500">
                    Điểm này nằm ngoài phạm vi điều phối của bạn (chỉ xem).
                  </p>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant={point.detail.hasVotedResolved ? "outline" : "primary"}
                    className="w-full text-xs"
                    disabled={
                      Boolean(point.detail.hasVotedResolved) || voteMutation.isPending
                    }
                    onClick={() => {
                      setVoteFeedback(null);
                      voteMutation.mutate(point.id);
                    }}
                  >
                    {voteMutation.isPending
                      ? "Đang gửi xác nhận..."
                      : point.detail.hasVotedResolved
                        ? "Bạn đã báo hết nguy hiểm"
                        : "Báo đã hết nguy hiểm"}
                  </Button>
                )}
                {voteFeedback && (
                  <p
                    className={`mt-1 text-[11px] font-medium ${
                      voteFeedback.isError ? "text-rose-600" : "text-emerald-700"
                    }`}
                  >
                    {voteFeedback.text}
                  </p>
                )}
              </div>
            )}
          </div>
        );

      case "SAFE_ZONE":
        return (
          <div>
            <DetailRow label="Tên điểm" value={point.detail.name} />
            <DetailRow label="Liên hệ" value={point.detail.contactPhone} />
            <DetailRow
              label="Loại"
              value={safePointTypeLabel[point.detail.safePointType]}
            />
            <AddressRow point={point} />
          </div>
        );

      case "WARE_HOUSE":
        return (
          <div>
            <DetailRow label="Tên kho" value={point.detail.name} />
            <DetailRow label="Quản lý" value={point.detail.managerPhone} />
            <AddressRow point={point} />
          </div>
        );
    }
  };

  return (
    <div className={`text-slate-900 ${className}`}>
      <header className="border-b border-slate-200 pb-1">
        <h1 className="text-base font-bold">
          {point ? pointTypeLabel[point.pointType] : "Chi tiết điểm"}
        </h1>
      </header>

      <section className="pt-1">{renderDetail()}</section>
    </div>
  );
}

function AddressRow({ point }: { point: MapPointDetailRes }) {
  return (
    <DetailRow
      label="Địa chỉ"
      value={
        <AddressValue
          address={point.address}
          latitude={point.latitude}
          longitude={point.longitude}
        />
      }
    />
  );
}

function EmergencyLevelBadge({ level }: { level: EmergencyLevel }) {
  return (
    <Tag tone={emergencyLevelTone[level]}>
      {emergencyLevelLabel[level]}
    </Tag>
  );
}

function GoogleMapsDirectionsLink({
  latitude,
  longitude,
}: {
  latitude: number;
  longitude: number;
}) {
  return (
    <a
      href={getGoogleMapsDirectionsUrl(latitude, longitude)}
      target="_blank"
      rel="noreferrer"
      className="font-semibold text-secondary underline-offset-2 hover:underline"
    >
      Chỉ đường
    </a>
  );
}

function AddressValue({
  address,
  latitude,
  longitude,
}: {
  address: string | null | undefined;
  latitude: number;
  longitude: number;
}) {
  return (
    <span>
      {address ?? "Chưa có dữ liệu"}{" "}
      <GoogleMapsDirectionsLink latitude={latitude} longitude={longitude} />
    </span>
  );
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: ReactNode | null | undefined;
}) {
  return (
    <div className="grid grid-cols-10 items-start">
      <p className="col-span-3 text-xs font-semibold text-slate-500">{label}</p>
      <p className="col-span-7 text-xs font-medium text-slate-900">
        {value ?? "Chưa có dữ liệu"}
      </p>
    </div>
  );
}
