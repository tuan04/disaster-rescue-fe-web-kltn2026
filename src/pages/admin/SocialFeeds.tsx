import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  FaCheckCircle,
  FaClock,
  FaEdit,
  FaExclamationTriangle,
  FaExternalLinkAlt,
  FaEye,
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
  DataTable,
  type DataTableColumn,
} from "@/components/ui/admin/AdminUi";
import Section from "@/components/ui/common/Section";
import EditSocialFeedModal from "@/components/admin/EditSocialFeedModal";
import SocialApprovalPolicyModal from "@/components/admin/SocialApprovalPolicyModal";
import SocialFeedDetailModal, {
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
import Button from "@/components/ui/common/Button";
import FormField from "@/components/ui/common/FormField";
import PageTitle from "@/components/ui/common/PageTitle";
import Pagination from "@/components/ui/common/Pagination";
import Tag from "@/components/ui/common/Tag";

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
              <Tag tone={platformMeta.tone} icon={<PlatformIcon size={12} />}>
                {platformMeta.label}
              </Tag>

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
            <Tag tone={statusMeta.tone}>{statusMeta.label}</Tag>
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
      className: "w-36 text-right",
      render: (record) => {
        const isApproving = approvingId === record.id;
        const isRejecting = rejectingId === record.id;
        const isPending = record.status === "PENDING";
        const isBusy = isApproving || isRejecting;

        return (
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="text-primary hover:bg-slate-100 hover:text-primary/80"
              icon={<FaEye size={14} />}
              onClick={() => setSelectedFeed(record)}
              title="Chi tiết"
              aria-label="Chi tiết"
            />

            {isPending && (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-amber-600 hover:bg-amber-50 hover:text-amber-700"
                  icon={<FaEdit size={14} />}
                  disabled={isBusy}
                  onClick={() => setEditingFeed(record)}
                  title="Sửa"
                  aria-label="Sửa"
                />

                <Button
                  variant="ghost"
                  size="icon"
                  className="text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"
                  icon={
                    isApproving ? (
                      <FaRedo className="animate-spin" size={13} />
                    ) : (
                      <FaCheckCircle size={14} />
                    )
                  }
                  disabled={isBusy}
                  onClick={() => handleApproveFeed(record.id)}
                  title={isApproving ? "Đang duyệt..." : "Duyệt"}
                  aria-label={isApproving ? "Đang duyệt..." : "Duyệt"}
                />

                <Button
                  variant="ghost"
                  size="icon"
                  className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  icon={
                    isRejecting ? (
                      <FaRedo className="animate-spin" size={13} />
                    ) : (
                      <FaTimesCircle size={14} />
                    )
                  }
                  disabled={isBusy}
                  onClick={() => handleRejectFeed(record.id)}
                  title={isRejecting ? "Đang từ chối..." : "Từ chối"}
                  aria-label={isRejecting ? "Đang từ chối..." : "Từ chối"}
                />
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
      <PageTitle
        title="Thu thập & Phân tích Tin MXH"
        subtitle="Dữ liệu bài đăng mạng xã hội (Facebook, Zalo, TikTok) được AI trích xuất và hỗ trợ điều phối cứu hộ."
        actions={
          <>
            <Button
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
            </Button>

            <Button
              variant="primary"
              size="sm"
              icon={<FaSlidersH size={12} />}
              onClick={() => setIsPolicyModalOpen(true)}
            >
              Cấu hình tự phê duyệt
            </Button>
          </>
        }
      />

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
                <Tag tone={policy?.enabled ? "success" : "default"}>
                  {policy?.enabled ? "ĐANG BẬT" : "ĐANG TẮT"}
                </Tag>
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
          <Button
            variant="outline"
            size="sm"
            icon={<FaSlidersH size={12} />}
            onClick={() => setIsPolicyModalOpen(true)}
          >
            Thiết lập quy tắc
          </Button>
        </div>
      </div>

      {/* Filters Card */}
      <Section>
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 max-w-xl">
            {/* Filter: sourcePlatform */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Nền tảng mạng xã hội
              </label>
              <FormField as="select"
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
              </FormField>
            </div>

            {/* Filter: status */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Trạng thái phê duyệt
              </label>
              <FormField as="select"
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
              </FormField>
            </div>
          </div>

          {hasFilterActive && (
            <div className="flex justify-end">
              <Button
                variant="unstyled"
                type="button"
                onClick={handleResetFilter}
                className="text-xs font-medium text-rose-600 hover:underline"
              >
                Đặt lại bộ lọc
              </Button>
            </div>
          )}
        </div>
      </Section>

      {/* Main Table Card */}
      <Section padding="none" className="overflow-hidden">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center px-5 py-16 text-slate-400">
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
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => refetch()}
            >
              Thử lại
            </Button>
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
              <Button variant="unstyled"
                type="button"
                onClick={handleResetFilter}
                className="mt-3 text-xs font-semibold text-cyan-700 hover:underline"
              >
                Xóa bộ lọc
              </Button>
            )}
          </div>
        ) : (
          <div className="flex flex-col">
            <DataTable columns={columns} rows={rows} />

            <Pagination
              page={page}
              size={size}
              totalPages={totalPages}
              totalElements={totalElements}
              currentCount={rows.length}
              itemLabel="tin"
              loading={isLoading}
              onPageChange={setPage}
              onSizeChange={(nextSize) => {
                setSize(nextSize);
                setPage(0);
              }}
            />
          </div>
        )}
      </Section>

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

