import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  FaCheckCircle,
  FaClock,
  FaEdit,
  FaExclamationTriangle,
  FaExternalLinkAlt,
  FaEye,
  FaFilter,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaRedo,
  FaRobot,
  FaRss,
  FaSlidersH,
  FaTimesCircle,
} from "react-icons/fa";
import toast from "react-hot-toast";

import {
  AdminButton,
  AdminCard,
  DataTable,
  type DataTableColumn,
  StatusTag,
} from "@/components/ui/admin/AdminUi";
import EditSocialFeedModal from "@/components/admin/EditSocialFeedModal";
import SocialApprovalPolicyModal from "@/components/admin/SocialApprovalPolicyModal";
import SocialFeedDetailModal, {
  getEmergencyLevelMeta,
  getPlatformMeta,
  getStatusMeta,
} from "@/components/admin/SocialFeedDetailModal";
import { formatDateTime } from "@/helpers/dateHelper";
import {
  approveSocialFeed,
  getSocialApprovalPolicy,
  getSocialFeedsPage,
  rejectSocialFeed,
} from "@/services/socialFeed";
import type {
  FeedStatus,
  SocialRawFeed,
  SocialRawFeedFilterRequest,
  SourcePlatform,
} from "@/types/socialFeed";

interface SocialFeedTableRow extends SocialRawFeed {
  key: string;
}

export default function SocialFeeds() {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  // Filters state matching sourcePlatform and status
  const [filter, setFilter] = useState<SocialRawFeedFilterRequest>({
    sourcePlatform: undefined,
    status: undefined,
  });

  // Detail Modal state
  const [selectedFeed, setSelectedFeed] = useState<SocialRawFeed | null>(null);

  // Policy Modal state
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);

  // Approving state
  const [approvingId, setApprovingId] = useState<string | null>(null);

  // Rejecting state
  const [rejectingId, setRejectingId] = useState<string | null>(null);

  // Edit Modal state
  const [editingFeed, setEditingFeed] = useState<SocialRawFeed | null>(null);

  // Query Approval Policy
  const {
    data: policy,
    isLoading: isPolicyLoading,
    refetch: refetchPolicy,
  } = useQuery({
    queryKey: ["social-approval-policy"],
    queryFn: getSocialApprovalPolicy,
  });

  // Handle manual approval
  const handleApproveFeed = async (feedId: string) => {
    try {
      setApprovingId(feedId);
      const approved = await approveSocialFeed(feedId);
      toast.success("Phê duyệt bài đăng mạng xã hội thành công!");
      refetch();
      if (selectedFeed && selectedFeed.id === feedId) {
        setSelectedFeed(approved);
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
      const msg =
        axiosErr?.response?.data?.message ||
        axiosErr?.message ||
        "Có lỗi xảy ra khi phê duyệt bài đăng!";
      toast.error(msg);
    } finally {
      setApprovingId(null);
    }
  };

  // Handle manual rejection
  const handleRejectFeed = async (feedId: string) => {
    const confirmed = window.confirm(
      "Bạn có chắc chắn muốn từ chối bài đăng mạng xã hội này không?"
    );
    if (!confirmed) return;

    try {
      setRejectingId(feedId);
      const rejected = await rejectSocialFeed(feedId);
      toast.success("Từ chối bài đăng mạng xã hội thành công!");
      refetch();
      if (selectedFeed && selectedFeed.id === feedId) {
        setSelectedFeed(rejected);
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
      const msg =
        axiosErr?.response?.data?.message ||
        axiosErr?.message ||
        "Có lỗi xảy ra khi từ chối bài đăng!";
      toast.error(msg);
    } finally {
      setRejectingId(null);
    }
  };


  // Query Feeds API
  const {
    data: pageData,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["admin-social-feeds", filter, page, size],
    queryFn: () => getSocialFeedsPage(filter, page, size),
  });

  const content = pageData?.content ?? [];
  const totalElements = pageData?.totalElements ?? 0;
  const totalPages = pageData?.totalPages ?? 1;

  const rows: SocialFeedTableRow[] = content.map((feed) => ({
    ...feed,
    key: feed.id,
  }));

  const handleResetFilter = () => {
    setFilter({
      sourcePlatform: undefined,
      status: undefined,
    });
    setPage(0);
  };

  const hasFilterActive = Boolean(
    filter.sourcePlatform || filter.status
  );

  // Columns definition
  const columns: DataTableColumn<SocialFeedTableRow>[] = [
    {
      key: "platform",
      title: "Nền tảng & Nguồn",
      className: "w-48",
      render: (record) => {
        const platformMeta = getPlatformMeta(record.sourcePlatform);
        const PlatformIcon = platformMeta.icon;
        return (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${platformMeta.badgeClass}`}
              >
                <PlatformIcon size={13} className={platformMeta.color} />
                <span>{platformMeta.label}</span>
              </span>

              {record.postUrl ? (
                <a
                  href={record.postUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-slate-400 hover:text-cyan-700"
                  title="Mở bài viết gốc"
                >
                  <FaExternalLinkAlt size={11} />
                </a>
              ) : null}
            </div>

            <span
              className="font-mono text-xs text-slate-400 truncate max-w-[170px]"
              title={record.id}
            >
              ID: {record.id.slice(0, 12)}...
            </span>
          </div>
        );
      },
    },
    {
      key: "content",
      title: "Nội dung AI phân tích",
      className: "min-w-[260px] max-w-[380px]",
      render: (record) => {
        const extracted = record.extractedData;
        const emergencyMeta = getEmergencyLevelMeta(extracted?.emergencyLevel);
        return (
          <div className="flex flex-col gap-1.5">
            <p
              className="line-clamp-2 text-xs leading-relaxed text-slate-800"
              title={record.rawContent}
            >
              {record.rawContent || "Không có nội dung bài viết"}
            </p>

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {extracted?.incidentType && (
                <span className="inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
                  {extracted.incidentType}
                </span>
              )}

              {extracted?.emergencyLevel && (
                <StatusTag tone={emergencyMeta.tone}>
                  {emergencyMeta.label}
                </StatusTag>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: "address",
      title: "Địa điểm",
      className: "min-w-[180px] max-w-[260px]",
      render: (record) => {
        const address = record.extractedData?.address;
        return address ? (
          <div
            className="flex items-start gap-1 text-xs text-slate-700"
            title={address}
          >
            <FaMapMarkerAlt
              size={11}
              className="text-rose-500 shrink-0 mt-0.5"
            />
            <span className="line-clamp-2">{address}</span>
          </div>
        ) : (
          <span className="text-xs text-slate-400">Chưa xác định vị trí</span>
        );
      },
    },
    {
      key: "phone",
      title: "Số điện thoại",
      className: "w-36",
      render: (record) => {
        const phone = record.extractedData?.reporterPhone;
        return phone ? (
          <a
            href={`tel:${phone}`}
            className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-cyan-700 hover:underline"
          >
            <FaPhoneAlt size={10} className="text-cyan-600 shrink-0" />
            <span>{phone}</span>
          </a>
        ) : (
          <span className="text-xs text-slate-400">Không có SĐT</span>
        );
      },
    },
    {
      key: "status",
      title: "Trạng thái duyệt",
      className: "w-36",
      render: (record) => {
        const statusMeta = getStatusMeta(record.status);
        return (
          <div className="flex flex-col items-start gap-1">
            <StatusTag tone={statusMeta.tone}>{statusMeta.label}</StatusTag>
            {record.approvalMode && (
              <span className="text-[11px] font-medium text-slate-400">
                {record.approvalMode === "AUTO" ? "Tự động duyệt" : "Thủ công"}
              </span>
            )}
            {record.approvalReason && (
              <span
                className="truncate max-w-[120px] text-[10px] text-slate-400 italic"
                title={record.approvalReason}
              >
                {record.approvalReason}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "receivedAt",
      title: "Thời gian nhận",
      className: "w-36",
      render: (record) => (
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <FaClock size={11} className="text-slate-400 shrink-0" />
          <span>{formatDateTime(record.receivedAt)}</span>
        </div>
      ),
    },
    {
      key: "actions",
      title: "Hành động",
      className: "w-56 text-right",
      render: (record) => {
        const isApproving = approvingId === record.id;
        const isRejecting = rejectingId === record.id;
        const isPending = record.status === "PENDING";
        const isBusy = isApproving || isRejecting;

        return (
          <div className="flex items-center justify-end gap-1.5">
            <AdminButton
              variant="link"
              size="sm"
              icon={<FaEye size={12} />}
              onClick={() => setSelectedFeed(record)}
            >
              Chi tiết
            </AdminButton>

            {isPending && (
              <>
                <AdminButton
                  variant="link"
                  size="sm"
                  className="text-amber-600 hover:text-amber-700 font-medium"
                  icon={<FaEdit size={11} />}
                  disabled={isBusy}
                  onClick={() => setEditingFeed(record)}
                >
                  Sửa
                </AdminButton>

                <AdminButton
                  variant="link"
                  size="sm"
                  className="text-emerald-600 hover:text-emerald-700 font-semibold"
                  icon={
                    isApproving ? (
                      <FaRedo className="animate-spin" size={11} />
                    ) : (
                      <FaCheckCircle size={11} />
                    )
                  }
                  disabled={isBusy}
                  onClick={() => handleApproveFeed(record.id)}
                >
                  {isApproving ? "Duyệt..." : "Duyệt"}
                </AdminButton>

                <AdminButton
                  variant="link"
                  size="sm"
                  className="text-rose-600 hover:text-rose-700 font-semibold"
                  icon={
                    isRejecting ? (
                      <FaRedo className="animate-spin" size={11} />
                    ) : (
                      <FaTimesCircle size={11} />
                    )
                  }
                  disabled={isBusy}
                  onClick={() => handleRejectFeed(record.id)}
                >
                  {isRejecting ? "Từ chối..." : "Từ chối"}
                </AdminButton>
              </>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-title font-bold text-slate-900">
            Thu thập & Phân tích Tin MXH
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Dữ liệu bài đăng mạng xã hội (Facebook, Zalo, TikTok) được AI trích xuất và hỗ trợ điều phối cứu hộ.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <AdminButton
            variant="outline"
            size="sm"
            icon={
              <FaRedo
                className={isFetching || isPolicyLoading ? "animate-spin" : ""}
                size={12}
              />
            }
            onClick={() => {
              refetch();
              refetchPolicy();
            }}
          >
            Làm mới
          </AdminButton>

          <AdminButton
            variant="primary"
            size="sm"
            icon={<FaSlidersH size={12} />}
            onClick={() => setIsPolicyModalOpen(true)}
          >
            Cấu hình tự phê duyệt
          </AdminButton>
        </div>
      </div>

      {/* Policy Overview Banner */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start sm:items-center gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
              policy?.enabled
                ? "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200"
                : "bg-slate-100 text-slate-500 ring-1 ring-slate-200"
            }`}
          >
            <FaRobot size={20} />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Chế độ tự động phê duyệt tin tức
              </span>
              {isPolicyLoading ? (
                <span className="text-xs text-slate-400">Đang tải cấu hình...</span>
              ) : (
                <StatusTag tone={policy?.enabled ? "success" : "default"}>
                  {policy?.enabled ? "ĐANG BẬT" : "ĐANG TẮT"}
                </StatusTag>
              )}
            </div>

            <p className="mt-0.5 text-xs text-slate-500">
              {policy?.enabled ? (
                <>
                  Hệ thống tự động duyệt các bài viết có độ tin cậy AI{" "}
                  <strong className="text-emerald-700 font-semibold">
                    ≥ {Math.round((policy.minConfidence ?? 0.9) * 100)}%
                  </strong>
                  {policy.enabledSince && (
                    <span className="text-slate-400 ml-1.5">
                      (Áp dụng từ {formatDateTime(policy.enabledSince)})
                    </span>
                  )}
                </>
              ) : (
                "Tất cả tin MXH thu thập được cần quản trị viên kiểm tra và duyệt thủ công trước khi chuyển sang điều phối."
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
          <AdminButton
            variant="outline"
            size="sm"
            icon={<FaSlidersH size={12} />}
            onClick={() => setIsPolicyModalOpen(true)}
          >
            Thiết lập quy tắc
          </AdminButton>
        </div>
      </div>

      {/* Filters Card */}
      <AdminCard>
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            <FaFilter size={12} />
            <span>Bộ lọc nguồn tin</span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 max-w-xl">
            {/* Filter: sourcePlatform */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Nền tảng mạng xã hội
              </label>
              <select
                value={filter.sourcePlatform || ""}
                onChange={(e) => {
                  const val = (e.target.value as SourcePlatform) || undefined;
                  setFilter((prev) => ({ ...prev, sourcePlatform: val }));
                  setPage(0);
                }}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
              >
                <option value="">Tất cả nền tảng</option>
                <option value="FACEBOOK">Facebook</option>
                <option value="ZALO">Zalo</option>
                <option value="TIKTOK">TikTok</option>
              </select>
            </div>

            {/* Filter: status */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Trạng thái phê duyệt
              </label>
              <select
                value={filter.status || ""}
                onChange={(e) => {
                  const val = (e.target.value as FeedStatus) || undefined;
                  setFilter((prev) => ({ ...prev, status: val }));
                  setPage(0);
                }}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
              >
                <option value="">Tất cả trạng thái duyệt</option>
                <option value="PENDING">Chờ phê duyệt (PENDING)</option>
                <option value="APPROVED">Đã phê duyệt (APPROVED)</option>
                <option value="REJECTED">Từ chối (REJECTED)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-slate-400">
              Tìm thấy: <strong className="text-slate-700">{totalElements}</strong> tin
              thu thập
            </span>

            {hasFilterActive && (
              <button
                type="button"
                onClick={handleResetFilter}
                className="text-xs font-medium text-rose-600 hover:underline"
              >
                Đặt lại bộ lọc
              </button>
            )}
          </div>
        </div>
      </AdminCard>

      {/* Main Table Card */}
      <AdminCard>
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400">
            <FaRedo className="animate-spin text-2xl text-cyan-700" />
            <p className="mt-3 text-sm">Đang tải dữ liệu tin mạng xã hội...</p>
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <FaExclamationTriangle className="text-3xl text-rose-500" />
            <h3 className="mt-3 text-base font-semibold text-slate-800">
              Lỗi khi tải dữ liệu tin mạng xã hội
            </h3>
            <p className="mt-1 text-sm text-slate-500 max-w-sm">
              {error instanceof Error
                ? error.message
                : "Vui lòng kiểm tra kết nối tới integration-service hoặc thử lại sau."}
            </p>
            <AdminButton
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => refetch()}
            >
              Thử lại
            </AdminButton>
          </div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <FaRss className="text-3xl text-slate-300" />
            <h3 className="mt-3 text-base font-semibold text-slate-700">
              Không có tin thu thập nào
            </h3>
            <p className="mt-1 text-sm text-slate-400 max-w-sm">
              Không tìm thấy bài viết nào khớp với điều kiện lọc hiện tại.
            </p>
            {hasFilterActive && (
              <button
                type="button"
                onClick={handleResetFilter}
                className="mt-3 text-xs font-semibold text-cyan-700 hover:underline"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <DataTable columns={columns} rows={rows} />

            {/* Pagination Controls đồng nhất với Users & StrategicPoints */}
            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>Số dòng mỗi trang:</span>
                <select
                  value={size}
                  onChange={(e) => {
                    setSize(Number(e.target.value));
                    setPage(0);
                  }}
                  className="h-8 rounded border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
                <span className="ml-2">
                  Hiển thị {rows.length > 0 ? page * size + 1 : 0} -{" "}
                  {Math.min((page + 1) * size, totalElements)} trên {totalElements}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <AdminButton
                  variant="outline"
                  size="sm"
                  disabled={page === 0 || isLoading}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  Trang trước
                </AdminButton>
                <span className="text-xs font-medium text-slate-600 px-2">
                  Trang {page + 1} / {totalPages || 1}
                </span>
                <AdminButton
                  variant="outline"
                  size="sm"
                  disabled={page + 1 >= totalPages || isLoading}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Trang sau
                </AdminButton>
              </div>
            </div>
          </div>
        )}
      </AdminCard>

      {/* Detail Modal */}
      <SocialFeedDetailModal
        open={Boolean(selectedFeed)}
        feed={selectedFeed}
        onClose={() => setSelectedFeed(null)}
        onApprove={handleApproveFeed}
        isApproving={selectedFeed ? approvingId === selectedFeed.id : false}
        onReject={handleRejectFeed}
        isRejecting={selectedFeed ? rejectingId === selectedFeed.id : false}
        onEdit={(feed) => setEditingFeed(feed)}
      />

      {/* Edit Feed Modal */}
      <EditSocialFeedModal
        open={Boolean(editingFeed)}
        feed={editingFeed}
        onClose={() => setEditingFeed(null)}
        onSuccess={(updated) => {
          refetch();
          if (selectedFeed && selectedFeed.id === updated.id) {
            setSelectedFeed(updated);
          }
        }}
      />

      {/* Social Approval Policy Modal */}
      <SocialApprovalPolicyModal
        open={isPolicyModalOpen}
        policy={policy ?? null}
        onClose={() => setIsPolicyModalOpen(false)}
        onSuccess={() => {
          refetchPolicy();
          refetch();
        }}
      />
    </div>
  );
}

