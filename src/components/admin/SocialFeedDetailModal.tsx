import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getMapPointDetail } from "@/services/dispatch";
import {
  FaCheckCircle,
  FaClock,
  FaCopy,
  FaEdit,
  FaExclamationTriangle,
  FaExternalLinkAlt,
  FaFacebook,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaRedo,
  FaRobot,
  FaTiktok,
  FaTimesCircle,
} from "react-icons/fa";
import { SiZalo } from "react-icons/si";
import toast from "react-hot-toast";

import Tag, { type TagTone } from "@/components/ui/common/Tag";
import Modal from "@/components/ui/common/Modal";
import { formatDateTime } from "@/helpers/dateHelper";
import type {
  DispatchStatus,
  FeedStatus,
  SocialRawFeed,
  SourcePlatform,
} from "@/types/socialFeed";
import Button from "@/components/ui/common/Button";

interface SocialFeedDetailModalProps {
  open: boolean;
  feed: SocialRawFeed | null;
  onClose: () => void;
  onApprove?: (feedId: string) => Promise<void> | void;
  isApproving?: boolean;
  onReject?: (feedId: string) => Promise<void> | void;
  isRejecting?: boolean;
  onEdit?: (feed: SocialRawFeed) => void;
}


export const getPlatformMeta = (
  platform: SourcePlatform
): { label: string; icon: typeof FaFacebook | typeof SiZalo | typeof FaTiktok | typeof FaRobot; tone: TagTone } => {
  switch (platform) {
    case "FACEBOOK":
      return {
        label: "Facebook",
        icon: FaFacebook,
        tone: "blue",
      };
    case "ZALO":
      return {
        label: "Zalo",
        icon: SiZalo,
        tone: "info",
      };
    case "TIKTOK":
      return {
        label: "TikTok",
        icon: FaTiktok,
        tone: "primary",
      };
    default:
      return {
        label: platform,
        icon: FaRobot,
        tone: "default",
      };
  }
};

export const getStatusMeta = (
  status: FeedStatus
): { label: string; tone: "warning" | "success" | "danger" } => {
  switch (status) {
    case "PENDING":
      return { label: "Chờ phê duyệt", tone: "warning" };
    case "APPROVED":
      return { label: "Đã phê duyệt", tone: "success" };
    case "REJECTED":
      return { label: "Từ chối", tone: "danger" };
    default:
      return { label: status, tone: "warning" };
  }
};

export const getDispatchStatusMeta = (
  dispatchStatus?: DispatchStatus | string
): { label: string; tone: "default" | "info" | "success" } => {
  switch (dispatchStatus) {
    case "NOT_REQUESTED":
      return { label: "Chưa điều phối", tone: "default" };
    case "QUEUED":
      return { label: "Đang chờ điều phối", tone: "info" };
    case "CREATED":
      return { label: "Đã tạo cứu hộ", tone: "success" };
    default:
      return { label: dispatchStatus || "Không rõ", tone: "default" };
  }
};


export const getEmergencyLevelMeta = (
  level?: string
): { label: string; tone: "danger" | "warning" | "info" | "default" } => {
  switch (level?.toUpperCase()) {
    case "HIGH":
      return { label: "Khẩn cấp cao", tone: "danger" };
    case "MEDIUM":
      return { label: "Trung bình", tone: "warning" };
    case "LOW":
      return { label: "Thấp", tone: "info" };
    default:
      return { label: level || "Chưa xác định", tone: "default" };
  }
};

export default function SocialFeedDetailModal({
  open,
  feed,
  onClose,
  onApprove,
  isApproving = false,
  onReject,
  isRejecting = false,
  onEdit,
}: SocialFeedDetailModalProps) {
  const [showRawJson, setShowRawJson] = useState(false);

  const rescueDetail = useQuery({
    queryKey: ["map-point-detail", feed?.rescueRequestId],
    queryFn: () => getMapPointDetail(feed!.rescueRequestId!),
    enabled: open && !!feed?.rescueRequestId,
  });
  const rescueCode = rescueDetail.data?.pointType === "SOS"
    ? rescueDetail.data.detail.code : undefined;

  if (!feed) return null;

  const platformMeta = getPlatformMeta(feed.sourcePlatform);
  const PlatformIcon = platformMeta.icon;
  const statusMeta = getStatusMeta(feed.status);
  const dispatchMeta = getDispatchStatusMeta(feed.dispatchStatus);
  const extracted = feed.extractedData;
  const emergencyMeta = getEmergencyLevelMeta(extracted?.emergencyLevel);

  const confidencePercent =
    typeof extracted?.confidence === "number"
      ? Math.round(extracted.confidence * 100)
      : null;

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`Đã sao chép ${label}!`);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Chi tiết tin thu thập mạng xã hội"
      size="2xl"
    >
      <div className="flex flex-col gap-5 text-sm text-slate-700">
        {/* Header Summary */}
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Tag tone={platformMeta.tone} size="md" icon={<PlatformIcon size={13} />}>
                {platformMeta.label}
              </Tag>
              <Tag tone={statusMeta.tone}>{statusMeta.label}</Tag>
              <Tag tone={dispatchMeta.tone}>{dispatchMeta.label}</Tag>
            </div>

            {feed.postUrl && (
              <a
                href={feed.postUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:text-cyan-800 hover:underline"
              >
                <span>Mở bài viết gốc</span>
                <FaExternalLinkAlt size={10} />
              </a>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
            <div className="flex items-center gap-1">
              <span>Mã bản ghi:</span>
              <span className="font-mono font-medium text-slate-800">
                {feed.id}
              </span>
              <Button variant="unstyled"
                type="button"
                onClick={() => copyToClipboard(feed.id, "Mã bản ghi")}
                className="text-slate-400 hover:text-cyan-700"
                title="Sao chép ID"
              >
                <FaCopy size={11} />
              </Button>
            </div>
            <div className="flex items-center gap-1">
              <FaClock size={11} className="text-slate-400" />
              <span>Thu nhận:</span>
              <strong className="text-slate-700">
                {formatDateTime(feed.receivedAt)}
              </strong>
            </div>
          </div>
        </div>

        {/* Nội dung bài đăng gốc */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Nội dung bài viết gốc
            </h4>
            <Button variant="unstyled"
              type="button"
              onClick={() => copyToClipboard(feed.rawContent, "Nội dung bài viết")}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-cyan-700"
            >
              <FaCopy size={11} />
              <span>Sao chép</span>
            </Button>
          </div>
          <div className="max-h-52 overflow-y-auto rounded-md border border-slate-200 bg-white p-3 font-normal leading-relaxed text-slate-800 shadow-inner">
            <p className="whitespace-pre-line text-sm">{feed.rawContent}</p>
          </div>
        </div>

        {/* Phân tích & Trích xuất từ AI */}
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-cyan-100 text-cyan-700">
                <FaRobot size={12} />
              </div>
              <h4 className="text-sm font-bold text-slate-800">
                Kết quả phân tích từ AI
              </h4>
              {feed.status === "PENDING" && onEdit && (
                <Button variant="unstyled"
                  type="button"
                  onClick={() => onEdit(feed)}
                  className="ml-2 inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-200 hover:bg-amber-100"
                  title="Chỉnh sửa thông tin trích xuất"
                >
                  <FaEdit size={10} />
                  <span>Sửa dữ liệu</span>
                </Button>
              )}
            </div>

            {confidencePercent !== null && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Độ tin cậy:</span>
                <span className="font-mono text-xs font-bold text-emerald-600">
                  {confidencePercent}%
                </span>
                <div className="h-2 w-16 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${confidencePercent}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <span className="text-xs text-slate-500">Mức độ khẩn cấp:</span>
              <div className="mt-1 flex items-center gap-2">
                <Tag tone={emergencyMeta.tone}>
                  {emergencyMeta.label}
                </Tag>
                {extracted?.isEmergency && (
                  <Tag tone="danger" icon={<FaExclamationTriangle size={10} />}>
                    Sự cố khẩn cấp
                  </Tag>
                )}
              </div>
            </div>

            <div>
              <span className="text-xs text-slate-500">Loại sự cố:</span>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {extracted?.incidentType || "Chưa xác định"}
              </p>
            </div>

            <div>
              <span className="text-xs text-slate-500">Số điện thoại liên hệ:</span>
              {extracted?.reporterPhone ? (
                <div className="mt-1 flex items-center gap-2">
                  <a
                    href={`tel:${extracted.reporterPhone}`}
                    className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-cyan-700 hover:underline"
                  >
                    <FaPhoneAlt size={11} />
                    <span>{extracted.reporterPhone}</span>
                  </a>
                  <Button variant="unstyled"
                    type="button"
                    onClick={() =>
                      copyToClipboard(
                        String(extracted.reporterPhone),
                        "Số điện thoại"
                      )
                    }
                    className="text-slate-400 hover:text-cyan-700"
                  >
                    <FaCopy size={11} />
                  </Button>
                </div>
              ) : (
                <p className="mt-1 text-sm text-slate-400">Không có trong tin</p>
              )}
            </div>

            <div>
              <span className="text-xs text-slate-500">Địa chỉ phát hiện:</span>
              <p className="mt-1 text-sm font-medium text-slate-800">
                {extracted?.address || "Chưa trích xuất được địa chỉ cụ thể"}
              </p>
            </div>

            {extracted?.latitude != null && extracted?.longitude != null && (
              <div className="sm:col-span-2">
                <span className="text-xs text-slate-500">Tọa độ GPS:</span>
                <div className="mt-1 flex items-center gap-3">
                  <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-slate-700">
                    <FaMapMarkerAlt size={12} className="text-rose-500" />
                    {extracted.latitude.toFixed(6)}, {extracted.longitude.toFixed(6)}
                  </span>
                  <a
                    href={`https://maps.google.com/?q=${extracted.latitude},${extracted.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-medium text-cyan-700 hover:underline"
                  >
                    Xem trên Google Maps
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Thông tin quy trình & Trạng thái hệ thống */}
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <h4 className="mb-3 border-b border-slate-100 pb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
            Trạng thái xử lý & Quy trình điều phối
          </h4>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <span className="text-xs text-slate-500">Phê duyệt (Approval):</span>
              <div className="mt-1 flex items-center gap-2">
                <Tag tone={statusMeta.tone}>{statusMeta.label}</Tag>
                {feed.approvalMode && (
                  <span className="text-xs font-medium text-slate-500">
                    ({feed.approvalMode === "AUTO" ? "Tự động" : "Thủ công"})
                  </span>
                )}
              </div>
              {feed.approvalReason && (
                <p className="mt-1 text-xs text-slate-500 italic">
                  Lý do: {feed.approvalReason}
                </p>
              )}
              {feed.approvedAt && (
                <p className="mt-0.5 text-xs text-slate-400">
                  Duyệt lúc: {formatDateTime(feed.approvedAt)}
                </p>
              )}
            </div>

            <div>
              <span className="text-xs text-slate-500">Điều phối cứu hộ (Dispatch):</span>
              <div className="mt-1 flex items-center gap-2">
                <Tag tone={dispatchMeta.tone}>{dispatchMeta.label}</Tag>
              </div>
              {feed.rescueRequestId && (
                <div className="mt-1 flex items-center gap-1.5">
                  <span className="text-xs text-slate-500">Mã yêu cầu cứu hộ:</span>
                  <span className="font-mono text-xs font-semibold text-cyan-700">
                    {rescueCode || (rescueDetail.isPending ? "Đang tải…" : "Không tải được mã")}
                  </span>
                  <Button variant="unstyled"
                    type="button"
                    onClick={() =>
                      copyToClipboard(rescueCode!, "Mã yêu cầu cứu hộ")
                    }
                    className="text-slate-400 hover:text-cyan-700"
                    title="Sao chép"
                    disabled={!rescueCode}
                  >
                    <FaCopy size={11} />
                  </Button>
                </div>
              )}
            </div>

            <div>
              <span className="text-xs text-slate-500">Thời gian khởi tạo:</span>
              <p className="mt-1 text-xs font-semibold text-slate-700">
                {formatDateTime(feed.createdAt || feed.receivedAt)}
              </p>
              {feed.autoNextCheckAt && (
                <p className="mt-0.5 text-xs text-slate-400">
                  Lần quét tiếp theo: {formatDateTime(feed.autoNextCheckAt)}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Debug / Raw Data Section */}
        <div className="border-t border-slate-200 pt-2">
          <div className="flex items-center justify-between">
            <Button variant="unstyled"
              type="button"
              onClick={() => setShowRawJson((prev) => !prev)}
              className="text-xs font-semibold text-cyan-700 hover:underline"
            >
              {showRawJson ? "Ẩn dữ liệu thô (JSON)" : "Xem dữ liệu thô (JSON)"}
            </Button>
          </div>

          {showRawJson && (
            <div className="mt-3 max-h-56 overflow-auto rounded-md bg-slate-900 p-3 font-mono text-xs text-emerald-400">
              <pre>{JSON.stringify(feed, null, 2)}</pre>
            </div>
          )}
        </div>

        {/* Modal Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            {feed.status === "PENDING" && (
              <>
                {onApprove && (
                  <Button
                    variant="primary"
                    size="md"
                    className="bg-emerald-600 hover:bg-emerald-700 font-semibold"
                    icon={
                      isApproving ? (
                        <FaRedo className="animate-spin" size={13} />
                      ) : (
                        <FaCheckCircle size={13} />
                      )
                    }
                    disabled={isApproving || isRejecting}
                    onClick={() => onApprove(feed.id)}
                  >
                    {isApproving ? "Đang phê duyệt..." : "Phê duyệt bài đăng"}
                  </Button>
                )}

                {onReject && (
                  <Button
                    variant="outline"
                    size="md"
                    className="border-rose-300 text-rose-600 hover:bg-rose-50 hover:text-rose-700 font-semibold"
                    icon={
                      isRejecting ? (
                        <FaRedo className="animate-spin" size={13} />
                      ) : (
                        <FaTimesCircle size={13} />
                      )
                    }
                    disabled={isApproving || isRejecting}
                    onClick={() => onReject(feed.id)}
                  >
                    {isRejecting ? "Đang từ chối..." : "Từ chối bài đăng"}
                  </Button>
                )}

                {onEdit && (
                  <Button
                    variant="outline"
                    size="md"
                    className="border-amber-300 text-amber-700 hover:bg-amber-50"
                    icon={<FaEdit size={13} />}
                    disabled={isApproving || isRejecting}
                    onClick={() => onEdit(feed)}
                  >
                    Chỉnh sửa dữ liệu
                  </Button>
                )}
              </>
            )}
          </div>

          <Button
            variant="outline"
            size="md"
            onClick={onClose}
            disabled={isApproving || isRejecting}
          >
            Đóng
          </Button>
        </div>
      </div>
    </Modal>
  );
}
