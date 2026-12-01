import { useState } from "react";
import {
  FaCheckCircle,
  FaCopy,
  FaEdit,
  FaExclamationTriangle,
  FaExternalLinkAlt,
  FaFacebook,
  FaRedo,
  FaRobot,
  FaTiktok,
  FaTimesCircle,
} from "react-icons/fa";
import { SiZalo } from "react-icons/si";
import toast from "react-hot-toast";

import Tag, { type TagTone } from "@/components/ui/common/Tag";
import Modal from "@/components/ui/common/Modal";
import DetailList, { DetailItem } from "@/components/ui/common/DetailList";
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
        {/* Header Tags */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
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
              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-700 hover:text-cyan-800 hover:underline"
            >
              <span>Mở bài viết gốc</span>
              <FaExternalLinkAlt size={10} />
            </a>
          )}
        </div>

        {/* Thông tin bài viết gốc */}
        <DetailList columns={1} divided title="Thông tin gốc">
          <DetailItem label="Mã bản ghi">
            <div className="flex items-center gap-1.5">
              <span className="select-all">{feed.id}</span>
              <Button
                variant="unstyled"
                type="button"
                onClick={() => copyToClipboard(feed.id, "Mã bản ghi")}
                className="text-slate-400 hover:text-cyan-700"
                title="Sao chép ID"
              >
                <FaCopy size={11} />
              </Button>
            </div>
          </DetailItem>

          <DetailItem
            label="Thời gian thu nhận"
            value={formatDateTime(feed.receivedAt)}
          />

          <DetailItem
            span={1}
            label={
              <div className="flex items-center justify-between gap-2">
                <span>Nội dung bài viết gốc</span>
                <Button
                  variant="unstyled"
                  type="button"
                  onClick={() =>
                    copyToClipboard(feed.rawContent, "Nội dung bài viết")
                  }
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-cyan-700"
                >
                  <FaCopy size={11} />
                  <span>Sao chép</span>
                </Button>
              </div>
            }
          >
            <div className="max-h-52 overflow-y-auto whitespace-pre-line leading-relaxed text-slate-900">
              {feed.rawContent}
            </div>
          </DetailItem>
        </DetailList>

        {/* Phân tích & Trích xuất từ AI */}
        <DetailList
          columns={2}
          divided
          title="Kết quả phân tích từ AI"
          titleRight={
            <>
              {feed.status === "PENDING" && onEdit && (
                <Button
                  variant="unstyled"
                  type="button"
                  onClick={() => onEdit(feed)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 hover:underline"
                  title="Chỉnh sửa thông tin trích xuất"
                >
                  <FaEdit size={11} />
                  <span>Sửa dữ liệu</span>
                </Button>
              )}
              {confidencePercent !== null && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-500">Độ tin cậy:</span>
                  <span className="font-semibold text-emerald-600">
                    {confidencePercent}%
                  </span>
                </div>
              )}
            </>
          }
        >
          <DetailItem label="Mức độ khẩn cấp">
            <div className="flex flex-wrap items-center gap-2">
              <Tag tone={emergencyMeta.tone}>{emergencyMeta.label}</Tag>
              {extracted?.isEmergency && (
                <Tag tone="danger" icon={<FaExclamationTriangle size={10} />}>
                  Sự cố khẩn cấp
                </Tag>
              )}
            </div>
          </DetailItem>

          <DetailItem
            label="Loại sự cố"
            value={extracted?.incidentType}
            emptyText="Chưa xác định"
          />

          <DetailItem
            label="Số điện thoại liên hệ"
            emptyText="Không có trong tin"
          >
            {extracted?.reporterPhone ? (
              <div className="flex items-center gap-2">
                <a
                  href={`tel:${extracted.reporterPhone}`}
                  className="text-cyan-700 hover:underline"
                >
                  {extracted.reporterPhone}
                </a>
                <Button
                  variant="unstyled"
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
            ) : null}
          </DetailItem>

          <DetailItem
            label="Địa chỉ phát hiện"
            value={extracted?.address}
            emptyText="Chưa trích xuất được địa chỉ cụ thể"
          />

          {extracted?.latitude != null && extracted?.longitude != null && (
            <DetailItem label="Tọa độ GPS" span={2}>
              <div className="flex flex-wrap items-center gap-3">
                <span>
                  {extracted.latitude.toFixed(6)},{" "}
                  {extracted.longitude.toFixed(6)}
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
            </DetailItem>
          )}
        </DetailList>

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
            <div className="mt-3 max-h-56 overflow-auto rounded-md bg-slate-900 p-3 text-xs text-emerald-400">
              <pre className="font-sans">{JSON.stringify(feed, null, 2)}</pre>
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
