import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  FaAmbulance,
  FaCheckCircle,
  FaClock,
  FaCommentDots,
  FaCopy,
  FaExclamationTriangle,
  FaExternalLinkAlt,
  FaEye,
  FaFilter,
  FaMapMarkerAlt,
  FaMobileAlt,
  FaPhoneAlt,
  FaRedo,
  FaRobot,
  FaSearch,
  FaShareAlt,
} from "react-icons/fa";
import toast from "react-hot-toast";

import {
  AdminButton,
  AdminCard,
  DataTable,
  type DataTableColumn,
  StatusTag,
} from "@/components/ui/admin/AdminUi";
import RescueDetailModal, {
  type RescueRequestRow,
} from "@/components/admin/RescueDetailModal";
import AssignRescueModal from "@/components/admin/AssignRescueModal";
import {
  emergencyLevelLabel,
  rescueStatusLabel,
} from "@/contants/mapPointLables";
import { formatDateTime } from "@/helpers/dateHelper";
import { getSosRequests } from "@/services/dispatch";
import { getAllLocations } from "@/services/location";
import type {
  EmergencyLevel,
  RequestSource,
} from "@/types/mapPoint";
import type {
  RescueRequestFilterRequest,
  RescueRequestListResponse,
  RescueStatus,
} from "@/types/rescueRequest";

interface SosRequestTableRow extends RescueRequestListResponse {
  key: string;
}

const emergencyToneMeta: Record<
  EmergencyLevel,
  { tone: "danger" | "warning" | "info"; label: string }
> = {
  HIGH: { tone: "danger", label: "Khẩn cấp cao" },
  MEDIUM: { tone: "warning", label: "Trung bình" },
  LOW: { tone: "info", label: "Thấp" },
};

const statusToneMeta: Record<
  RescueStatus,
  { tone: "warning" | "info" | "success" | "danger" | "default"; label: string }
> = {
  PENDING: { tone: "warning", label: "Chờ tiếp nhận" },
  ACCEPTED: { tone: "info", label: "Đã tiếp nhận" },
  COMPLETED: { tone: "success", label: "Hoàn thành" },
  SAFE: { tone: "success", label: "Đã an toàn" },
  HIDDEN: { tone: "default", label: "Đã ẩn" },
};

const sourceMeta: Record<
  RequestSource,
  { label: string; badgeClass: string; icon: typeof FaMobileAlt }
> = {
  APP: {
    label: "App SOS",
    badgeClass: "bg-sky-50 text-sky-700 ring-sky-600/20",
    icon: FaMobileAlt,
  },
  SOCIAL: {
    label: "Mạng xã hội",
    badgeClass: "bg-purple-50 text-purple-700 ring-purple-600/20",
    icon: FaShareAlt,
  },
  SMS: {
    label: "SMS",
    badgeClass: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    icon: FaCommentDots,
  },
};

export default function Reports() {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  // Filter state
  const [filter, setFilter] = useState<RescueRequestFilterRequest>({
    keyword: "",
    emergencyLevel: undefined,
    status: undefined,
    source: undefined,
    locationId: undefined,
  });

  const [searchInput, setSearchInput] = useState("");

  // Modal states
  const [selectedRescue, setSelectedRescue] = useState<RescueRequestRow | null>(null);
  const [assignRescue, setAssignRescue] = useState<RescueRequestRow | null>(null);

  // Fetch locations for filter
  const { data: locations = [] } = useQuery({
    queryKey: ["admin-locations-list"],
    queryFn: getAllLocations,
    staleTime: 5 * 60 * 1000,
  });

  // Fetch SOS requests
  const {
    data: pageData,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["admin-sos-requests", filter, page, size],
    queryFn: () => getSosRequests(filter, page, size),
  });

  const content = pageData?.content ?? [];
  const totalElements = pageData?.totalElements ?? 0;
  const totalPages = pageData?.totalPages ?? 1;

  const rows: SosRequestTableRow[] = useMemo(() => {
    return content.map((item) => ({
      ...item,
      key: item.id,
    }));
  }, [content]);

  // Map item to row for modal reuse
  const mapToRescueRow = (item: RescueRequestListResponse): RescueRequestRow => ({
    key: item.id,
    id: item.id,
    code: item.code,
    address: item.address || "Chưa xác định địa chỉ cụ thể",
    latitude: item.latitude || 0,
    longitude: item.longitude || 0,
    createdAt: item.createdAt,
    reporterPhone: item.reporterPhone || "-",
    content: item.content || "Không có nội dung mô tả",
    emergencyLevel: item.emergencyLevel || "MEDIUM",
    source: item.source || "APP",
    status: item.status || "PENDING",
    raw: {
      id: item.id,
      pointType: "SOS",
      latitude: item.latitude || 0,
      longitude: item.longitude || 0,
      address: item.address || "",
      createdAt: item.createdAt,
      locationId: item.locationId,
      detail: {
        id: item.id,
        code: item.code,
        reporterId: item.reporterId,
        reporterPhone: item.reporterPhone,
        content: item.content,
        emergencyLevel: item.emergencyLevel,
        status: item.status,
        source: item.source,
        aiEvaluation: item.aiEvaluation,
        completeAt: item.completeAt,
      },
    } as any,
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFilter((prev) => ({ ...prev, keyword: searchInput.trim() || undefined }));
    setPage(0);
  };

  const handleResetFilter = () => {
    setFilter({
      keyword: "",
      emergencyLevel: undefined,
      status: undefined,
      source: undefined,
      locationId: undefined,
    });
    setSearchInput("");
    setPage(0);
  };

  const hasFilterActive = Boolean(
    filter.keyword ||
      filter.emergencyLevel ||
      filter.status ||
      filter.source ||
      filter.locationId,
  );

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`Đã sao chép ${label}`);
  };

  // Columns definition
  const columns: DataTableColumn<SosRequestTableRow>[] = [
    {
      key: "id",
      title: "Mã yêu cầu & Nguồn",
      className: "w-44",
      render: (record) => {
        const meta = sourceMeta[record.source] || sourceMeta.APP;
        const Icon = meta.icon;
        const code = record.code || "Chưa có mã";

        return (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-slate-800">
              <span>{code}</span>
              <button
                type="button"
                onClick={() => handleCopy(record.code, "Mã yêu cầu SOS")}
                disabled={!record.code}
                className="text-slate-400 hover:text-cyan-700"
                title="Sao chép mã SOS"
              >
                <FaCopy size={11} />
              </button>
            </div>
            <div>
              <span
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${meta.badgeClass}`}
              >
                <Icon size={10} />
                {meta.label}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      key: "emergencyLevel",
      title: "Mức độ khẩn cấp",
      className: "w-36",
      render: (record) => {
        const meta = emergencyToneMeta[record.emergencyLevel] || {
          tone: "default" as const,
          label: emergencyLevelLabel[record.emergencyLevel] || record.emergencyLevel,
        };

        return (
          <div className="flex items-center gap-1.5">
            {record.emergencyLevel === "HIGH" && (
              <FaExclamationTriangle className="text-rose-600 animate-pulse" size={12} />
            )}
            <StatusTag tone={meta.tone}>{meta.label}</StatusTag>
          </div>
        );
      },
    },
    {
      key: "reporter",
      title: "Người báo & SĐT",
      className: "w-40",
      render: (record) => {
        const phone = record.reporterPhone || "Chưa có SĐT";
        const hasPhone = Boolean(record.reporterPhone && record.reporterPhone !== "-");

        return (
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
              <FaPhoneAlt size={10} className="text-slate-400 shrink-0" />
              {hasPhone ? (
                <a
                  href={`tel:${phone}`}
                  className="hover:text-cyan-700 hover:underline"
                >
                  {phone}
                </a>
              ) : (
                <span className="text-slate-400 italic">Chưa có SĐT</span>
              )}
              {hasPhone && (
                <button
                  type="button"
                  onClick={() => handleCopy(phone, "Số điện thoại")}
                  className="text-slate-400 hover:text-slate-700"
                  title="Sao chép số điện thoại"
                >
                  <FaCopy size={10} />
                </button>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: "content",
      title: "Nội dung cứu hộ & Đánh giá AI",
      className: "min-w-[260px] max-w-[380px]",
      render: (record) => {
        return (
          <div className="flex flex-col gap-1.5">
            <p className="line-clamp-2 text-xs text-slate-800" title={record.content}>
              {record.content || <span className="italic text-slate-400">Không có mô tả</span>}
            </p>
            {record.aiEvaluation && (
              <div
                className="flex items-start gap-1 rounded bg-amber-50/80 p-1.5 text-[11px] text-amber-900 border border-amber-200/60 line-clamp-2"
                title={`AI Đánh giá: ${record.aiEvaluation}`}
              >
                <FaRobot className="shrink-0 text-amber-600 mt-0.5" size={11} />
                <span className="truncate">
                  <strong className="font-semibold">AI:</strong> {record.aiEvaluation}
                </span>
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: "location",
      title: "Địa chỉ & Vị trí",
      className: "min-w-[200px] max-w-[260px]",
      render: (record) => {
        const hasCoords = record.latitude != null && record.longitude != null;
        return (
          <div className="flex flex-col gap-1 text-xs text-slate-600">
            <div className="flex items-start gap-1">
              <FaMapMarkerAlt className="shrink-0 text-rose-500 mt-0.5" size={12} />
              <span className="line-clamp-2" title={record.address || "Chưa có địa chỉ"}>
                {record.address || <span className="italic text-slate-400">Chưa có địa chỉ cụ thể</span>}
              </span>
            </div>
            {hasCoords && (
              <span className="text-[10px] text-slate-400 font-mono pl-4">
                [{record.latitude?.toFixed(4)}, {record.longitude?.toFixed(4)}]
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "status",
      title: "Trạng thái",
      className: "w-32",
      render: (record) => {
        const meta = statusToneMeta[record.status] || {
          tone: "default" as const,
          label: rescueStatusLabel[record.status as keyof typeof rescueStatusLabel] || record.status,
        };

        return <StatusTag tone={meta.tone}>{meta.label}</StatusTag>;
      },
    },
    {
      key: "createdAt",
      title: "Thời gian gửi",
      className: "w-36",
      render: (record) => (
        <div className="flex items-center gap-1 text-xs text-slate-500">
          <FaClock className="shrink-0 text-slate-400" size={11} />
          <span>{record.createdAt ? formatDateTime(record.createdAt) : "-"}</span>
        </div>
      ),
    },
    {
      key: "actions",
      title: "Thao tác",
      className: "text-right",
      render: (record) => {
        const row = mapToRescueRow(record);
        return (
          <div className="flex items-center justify-end gap-1.5">
            <AdminButton
              variant="link"
              size="sm"
              icon={<FaAmbulance size={13} />}
              onClick={() => setAssignRescue(row)}
              className="text-slate-600 hover:text-slate-900 font-semibold"
            >
              Cứu hộ
            </AdminButton>
            <AdminButton
              variant="link"
              size="sm"
              icon={<FaEye size={13} />}
              onClick={() => setSelectedRescue(row)}
            >
              Xem
            </AdminButton>
            {record.latitude != null && record.longitude != null ? (
              <a
                href={`https://www.google.com/maps?q=${record.latitude},${record.longitude}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                title="Mở trên Google Maps"
              >
                <FaExternalLinkAlt size={11} />
              </a>
            ) : null}
          </div>
        );
      },
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold tracking-tight text-slate-800">
              Yêu cầu cứu hộ SOS
            </h2>
            <span className="inline-flex items-center rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
              Thời gian thực
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Tiếp nhận, thẩm định và điều phối các yêu cầu cứu nạn khẩn cấp từ người dân, mạng xã hội và tin nhắn SMS.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <AdminButton
            variant="outline"
            icon={<FaRedo className={isFetching ? "animate-spin text-cyan-600" : ""} />}
            onClick={() => refetch()}
            disabled={isFetching}
          >
            Làm mới
          </AdminButton>
        </div>
      </div>

      {/* Filter Card */}
      <AdminCard>
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <FaFilter size={12} className="text-cyan-700" />
              <span>Bộ lọc tìm kiếm yêu cầu cứu hộ</span>
            </div>
            {hasFilterActive && (
              <button
                type="button"
                onClick={handleResetFilter}
                className="text-xs font-medium text-rose-600 hover:underline"
              >
                Xóa tất cả bộ lọc
              </button>
            )}
          </div>

          {/* Search keyword */}
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={13} />
              <input
                type="text"
                placeholder="Tìm theo mã SOS, số điện thoại, địa chỉ..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="h-10 w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
              />
            </div>
            <AdminButton variant="primary" type="submit">
              Tìm kiếm
            </AdminButton>
          </form>

          {/* Filter Dropdowns Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
            {/* Filter: Emergency Level */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Mức độ khẩn cấp
              </label>
              <select
                value={filter.emergencyLevel || ""}
                onChange={(e) => {
                  const val = (e.target.value as EmergencyLevel) || undefined;
                  setFilter((prev) => ({ ...prev, emergencyLevel: val }));
                  setPage(0);
                }}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
              >
                <option value="">Tất cả mức độ</option>
                <option value="HIGH">Khẩn cấp cao (HIGH)</option>
                <option value="MEDIUM">Trung bình (MEDIUM)</option>
                <option value="LOW">Thấp (LOW)</option>
              </select>
            </div>

            {/* Filter: Status */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Trạng thái tiếp nhận
              </label>
              <select
                value={filter.status || ""}
                onChange={(e) => {
                  const val = (e.target.value as RescueStatus) || undefined;
                  setFilter((prev) => ({ ...prev, status: val }));
                  setPage(0);
                }}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
              >
                <option value="">Tất cả trạng thái</option>
                <option value="PENDING">Chờ tiếp nhận (PENDING)</option>
                <option value="ACCEPTED">Đã tiếp nhận (ACCEPTED)</option>
                <option value="COMPLETED">Hoàn thành (COMPLETED)</option>
                <option value="SAFE">Đã an toàn (SAFE)</option>
                <option value="HIDDEN">Đã ẩn (HIDDEN)</option>
              </select>
            </div>

            {/* Filter: Source */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Nguồn tiếp nhận
              </label>
              <select
                value={filter.source || ""}
                onChange={(e) => {
                  const val = (e.target.value as RequestSource) || undefined;
                  setFilter((prev) => ({ ...prev, source: val }));
                  setPage(0);
                }}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
              >
                <option value="">Tất cả nguồn tin</option>
                <option value="APP">Ứng dụng di động (APP)</option>
                <option value="SOCIAL">Mạng xã hội (SOCIAL)</option>
                <option value="SMS">Tin nhắn SMS</option>
              </select>
            </div>

            {/* Filter: Location Area */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Khu vực địa phương
              </label>
              <select
                value={filter.locationId || ""}
                onChange={(e) => {
                  const val = e.target.value || undefined;
                  setFilter((prev) => ({ ...prev, locationId: val }));
                  setPage(0);
                }}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
              >
                <option value="">Tất cả khu vực</option>
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Filter Footer */}
          <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
            <span>
              Tìm thấy: <strong className="text-slate-800 font-semibold">{totalElements}</strong> yêu cầu cứu hộ
            </span>
          </div>
        </div>
      </AdminCard>

      {/* Data Table Card */}
      <AdminCard>
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-cyan-600 border-t-transparent" />
            <p className="mt-3 text-sm font-medium text-slate-600">Đang tải danh sách yêu cầu cứu hộ...</p>
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <FaExclamationTriangle className="text-3xl text-rose-500" />
            <h3 className="mt-3 text-base font-semibold text-slate-800">Không thể tải dữ liệu</h3>
            <p className="mt-1 text-sm text-slate-500 max-w-sm">
              {(error as Error)?.message || "Đã xảy ra lỗi khi kết nối tới máy chủ điều phối."}
            </p>
            <AdminButton variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
              Thử lại
            </AdminButton>
          </div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <FaCheckCircle className="text-3xl text-emerald-400" />
            <h3 className="mt-3 text-base font-semibold text-slate-700">Không có yêu cầu cứu hộ nào</h3>
            <p className="mt-1 text-sm text-slate-400 max-w-sm">
              Không tìm thấy bản ghi nào khớp với điều kiện lọc hiện tại.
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

            {/* Pagination Controls */}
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

      {/* Rescue Detail Modal */}
      <RescueDetailModal
        open={Boolean(selectedRescue)}
        rescue={selectedRescue}
        onClose={() => setSelectedRescue(null)}
        onAssign={(rescue) => {
          setSelectedRescue(null);
          setAssignRescue(rescue);
        }}
      />

      {/* Assign Rescue Modal */}
      <AssignRescueModal
        open={Boolean(assignRescue)}
        rescue={assignRescue}
        onClose={() => setAssignRescue(null)}
        onSuccess={() => {
          refetch();
          toast.success("Điều phối đội cứu hộ thành công");
        }}
      />
    </div>
  );
}
