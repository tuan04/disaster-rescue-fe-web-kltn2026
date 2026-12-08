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
  FaMapMarkerAlt,
  FaMobileAlt,
  FaPhoneAlt,
  FaRedo,
  FaSearch,
  FaShareAlt,
} from "react-icons/fa";
import toast from "react-hot-toast";
import { useCoordinatorZones, type ScopeFilter } from "@/hooks/useCoordinatorZones";

import {
  DataTable,
  type DataTableColumn,
} from "@/components/ui/admin/AdminUi";
import Section from "@/components/ui/common/Section";
import FormField from "@/components/ui/common/FormField";
import PageTitle from "@/components/ui/common/PageTitle";
import Pagination from "@/components/ui/common/Pagination";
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
import Button from "@/components/ui/common/Button";
import Tag, { type TagTone } from "@/components/ui/common/Tag";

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
  { label: string; tone: TagTone; icon: typeof FaMobileAlt }
> = {
  APP: {
    label: "App SOS",
    tone: "info",
    icon: FaMobileAlt,
  },
  SOCIAL: {
    label: "Mạng xã hội",
    tone: "magenta",
    icon: FaShareAlt,
  },
  SMS: {
    label: "SMS",
    tone: "success",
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
  const { isCoordinator, myLocationIds, canManageInScope } = useCoordinatorZones();
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>("IN_SCOPE");

  const effectiveFilter = useMemo<RescueRequestFilterRequest>(() => {
    if (
      isCoordinator &&
      scopeFilter === "IN_SCOPE" &&
      myLocationIds.length === 1 &&
      !filter.locationId
    ) {
      return { ...filter, locationId: myLocationIds[0] };
    }
    return filter;
  }, [filter, isCoordinator, myLocationIds, scopeFilter]);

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
    queryKey: ["admin-sos-requests", effectiveFilter, page, size],
    queryFn: () => getSosRequests(effectiveFilter, page, size),
  });

  const content = pageData?.content ?? [];
  const totalElements = pageData?.totalElements ?? 0;
  const totalPages = pageData?.totalPages ?? 1;

  const rows: SosRequestTableRow[] = useMemo(() => {
    return content
      .filter((item) => {
        if (!isCoordinator || scopeFilter === "ALL") return true;
        const inScope = canManageInScope(item.locationId);
        return scopeFilter === "IN_SCOPE" ? inScope : !inScope;
      })
      .map((item) => ({
        ...item,
        key: item.id,
      }));
  }, [content, isCoordinator, scopeFilter, canManageInScope]);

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
    setScopeFilter("IN_SCOPE");
    setPage(0);
  };

  const hasFilterActive = Boolean(
    filter.keyword ||
      filter.emergencyLevel ||
      filter.status ||
      filter.source ||
      filter.locationId ||
      (isCoordinator && scopeFilter !== "IN_SCOPE"),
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
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <span>{code}</span>
              <Button variant="unstyled"
                type="button"
                onClick={() => handleCopy(record.code, "Mã yêu cầu SOS")}
                disabled={!record.code}
                className="text-slate-400 hover:text-cyan-700"
                title="Sao chép mã SOS"
              >
                <FaCopy size={11} />
              </Button>
            </div>
            <div>
              <Tag tone={meta.tone} icon={<Icon size={10} />}>
                {meta.label}
              </Tag>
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
            <Tag tone={meta.tone}>{meta.label}</Tag>
          </div>
        );
      },
    },
    {
      key: "reporter",
      title: "SĐT Người báo",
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
                <Button variant="unstyled"
                  type="button"
                  onClick={() => handleCopy(phone, "Số điện thoại")}
                  className="text-slate-400 hover:text-slate-700"
                  title="Sao chép số điện thoại"
                >
                  <FaCopy size={10} />
                </Button>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: "location",
      title: "Địa chỉ",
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
              <span className="text-[10px] text-slate-400 pl-4">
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

        return <Tag tone={meta.tone}>{meta.label}</Tag>;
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
        const canManage = canManageInScope(record.locationId);
        return (
          <div className="flex items-center justify-end gap-1">
            {canManage && (
              <Button
                variant="ghost"
                size="icon"
                icon={<FaAmbulance size={14} />}
                onClick={() => setAssignRescue(row)}
                className="text-cyan-700 hover:bg-cyan-50 hover:text-cyan-800"
                title="Phân công cứu hộ"
                aria-label="Phân công cứu hộ"
              />
            )}
            <Button
              variant="ghost"
              size="icon"
              icon={<FaEye size={14} />}
              onClick={() => setSelectedRescue(row)}
              className="text-primary hover:bg-slate-100 hover:text-primary/80"
              title="Xem chi tiết"
              aria-label="Xem chi tiết"
            />
            {record.latitude != null && record.longitude != null ? (
              <a
                href={`https://www.google.com/maps?q=${record.latitude},${record.longitude}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                title="Mở trên Google Maps"
                aria-label="Mở trên Google Maps"
              >
                <FaExternalLinkAlt size={12} />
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
      <PageTitle
        title="Yêu cầu cứu hộ"
        subtitle="Tiếp nhận, thẩm định và điều phối các yêu cầu cứu nạn khẩn cấp từ người dân, mạng xã hội và tin nhắn SMS."
        actions={
          <Button
            variant="outline"
            icon={<FaRedo className={isFetching ? "animate-spin text-cyan-600" : ""} />}
            onClick={() => refetch()}
            disabled={isFetching}
          >
            Làm mới
          </Button>
        }
      />

      {/* Filter Card */}
      <Section>
        <div className="flex flex-col gap-4">
          {/* Search keyword */}
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <FormField
              type="text"
              containerClassName="flex-1"
              icon={<FaSearch size={13} />}
              placeholder="Tìm theo mã SOS, số điện thoại, địa chỉ..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="text-slate-700 focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
            />
            <Button variant="primary" type="submit">
              Tìm kiếm
            </Button>
          </form>

          {/* Filter Dropdowns Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
            {/* Filter: Emergency Level */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Mức độ khẩn cấp
              </label>
              <FormField as="select"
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
              </FormField>
            </div>

            {/* Filter: Status */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Trạng thái tiếp nhận
              </label>
              <FormField as="select"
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
              </FormField>
            </div>

            {/* Filter: Source */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Nguồn tiếp nhận
              </label>
              <FormField as="select"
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
              </FormField>
            </div>

            {/* Filter: Location Area */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Khu vực địa phương
              </label>
              <FormField as="select"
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
              </FormField>
            </div>

            {isCoordinator && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Phạm vi điều phối
                </label>
                <FormField
                  as="select"
                  value={scopeFilter}
                  onChange={(e) => {
                    setScopeFilter(e.target.value as ScopeFilter);
                    setPage(0);
                  }}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                >
                  <option value="ALL">Tất cả phạm vi</option>
                  <option value="IN_SCOPE">Thuộc quyền quản lý</option>
                  <option value="OUT_OF_SCOPE">Ngoài phạm vi</option>
                </FormField>
              </div>
            )}
          </div>

          {hasFilterActive && (
            <div className="flex justify-end">
              <Button
                variant="unstyled"
                type="button"
                onClick={handleResetFilter}
                className="text-xs font-medium text-rose-600 hover:underline"
              >
                Xóa tất cả bộ lọc
              </Button>
            </div>
          )}
        </div>
      </Section>

      {/* Data Table Card */}
      <Section padding="none" className="overflow-hidden">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center px-5 py-20 text-center">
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
            <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
              Thử lại
            </Button>
          </div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <FaCheckCircle className="text-3xl text-emerald-400" />
            <h3 className="mt-3 text-base font-semibold text-slate-700">Không có yêu cầu cứu hộ nào</h3>
            <p className="mt-1 text-sm text-slate-400 max-w-sm">
              Không tìm thấy bản ghi nào khớp với điều kiện lọc hiện tại.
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
              itemLabel="yêu cầu"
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
