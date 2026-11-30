import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  FaLayerGroup,
  FaRedo,
  FaPhoneAlt,
  FaUser,
  FaExclamationTriangle,
  FaEye,
  FaEdit,
  FaPlus,
} from "react-icons/fa";

import {
  DataTable,
  type DataTableColumn,
} from "@/components/ui/admin/AdminUi";
import Section from "@/components/ui/common/Section";
import CreateZoneModal from "@/components/admin/CreateZoneModal";
import EditZoneModal from "@/components/admin/EditZoneModal";
import ZoneDetailModal from "@/components/admin/ZoneDetailModal";
import { getLocationPages } from "@/services/location";
import { getUserNames } from "@/services/user";
import {
  locationStatusMeta,
  type LocationFilterParams,
  type LocationPageResponse,
  type LocationStatus,
} from "@/types/location";
import Button from "@/components/ui/common/Button";
import FormField from "@/components/ui/common/FormField";
import PageTitle from "@/components/ui/common/PageTitle";
import Pagination from "@/components/ui/common/Pagination";
import Tag from "@/components/ui/common/Tag";

interface ZoneTableRow extends LocationPageResponse {
  key: string;
}

export default function ZoneManagement() {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  // Filters
  const [statusFilter, setStatusFilter] = useState<LocationStatus | "ALL">("ALL");
  const [activeFilter, setActiveFilter] = useState<"ALL" | "TRUE" | "FALSE">("ALL");
  const [userIdFilter, setUserIdFilter] = useState("");

  // Modals state
  const [selectedZone, setSelectedZone] = useState<LocationPageResponse | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editZone, setEditZone] = useState<LocationPageResponse | null>(null);

  // Query Users for dropdown: http://localhost:8000/api/v1/users/names
  const { data: userOptions = [], isLoading: isLoadingUsers } = useQuery({
    queryKey: ["user-names"],
    queryFn: getUserNames,
    staleTime: 5 * 60 * 1000,
  });


  const filterParams: LocationFilterParams = useMemo(() => {
    const params: LocationFilterParams = {
      page,
      size,
    };
    if (statusFilter !== "ALL") {
      params.status = statusFilter;
    }
    if (activeFilter === "TRUE") {
      params.isActive = true;
    } else if (activeFilter === "FALSE") {
      params.isActive = false;
    }
    if (userIdFilter.trim()) {
      params.userId = userIdFilter.trim();
    }
    return params;
  }, [page, size, statusFilter, activeFilter, userIdFilter]);

  const {
    data: pageData,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["locations-pages", filterParams],
    queryFn: () => getLocationPages(filterParams),
  });

  const content = pageData?.content ?? [];
  const totalElements = pageData?.totalElements ?? 0;
  const totalPages = pageData?.totalPages ?? 1;

  const rows: ZoneTableRow[] = useMemo(
    () => content.map((loc) => ({ ...loc, key: loc.id })),
    [content]
  );

  // Tổng hợp danh sách người quản trị từ user-service VÀ từ các khu vực hiện có
  const allUserOptions = useMemo(() => {
    const map = new Map<string, string>();
    userOptions.forEach((u) => {
      if (u.id && u.name) map.set(u.id, u.name);
    });
    content.forEach((loc) => {
      if (loc.userId && !map.has(loc.userId)) {
        map.set(loc.userId, loc.userName || "Quản trị viên khu vực");
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [userOptions, content]);

  const handleResetFilter = () => {
    setStatusFilter("ALL");
    setActiveFilter("ALL");
    setUserIdFilter("");
    setPage(0);
  };

  // Table Columns Definition
  const columns: DataTableColumn<ZoneTableRow>[] = [
    {
      key: "name",
      title: "Khu vực điều phối",
      render: (record) => (
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-secondary">
            <FaLayerGroup size={18} />
          </div>
          <div>
            <div className="font-semibold text-text">{record.name}</div>
            <div className="mt-1 font-mono text-xs text-slate-500 select-all">{record.code || "Chưa có mã"}</div>
          </div>
        </div>
      ),
    },
    {
      key: "manager",
      title: "Người quản trị",
      render: (record) =>
        record.userName || record.userPhone ? (
          <div>
            <div className="flex items-center gap-1.5 font-medium text-text">
              <FaUser size={12} className="text-slate-400" />
              <span>{record.userName || "Chưa có tên"}</span>
            </div>
            {record.userPhone && (
              <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                <FaPhoneAlt size={10} className="text-slate-400" />
                <span>{record.userPhone}</span>
              </div>
            )}
          </div>
        ) : (
          <span className="inline-flex items-center text-xs italic text-slate-400">
            Chưa gán quản lý
          </span>
        ),
    },
    {
      key: "radius",
      title: "Bán kính ứng cứu",
      render: (record) => (
        <div className="text-sm font-medium text-slate-700">
          {record.radiusMeters ? (
            <span>
              {record.radiusMeters >= 1000
                ? `${(record.radiusMeters / 1000).toLocaleString()} km`
                : `${record.radiusMeters.toLocaleString()} m`}
            </span>
          ) : (
            <span className="text-slate-400">-</span>
          )}
        </div>
      ),
    },
    {
      key: "status",
      title: "Trạng thái",
      render: (record) => {
        const meta = locationStatusMeta[record.status] || {
          label: record.status,
          tone: "default",
        };
        return <Tag tone={meta.tone}>{meta.label}</Tag>;
      },
    },
    {
      key: "isActive",
      title: "Kích hoạt",
      render: (record) => (
        <Tag tone={record.isActive ? "success" : "default"}>
          {record.isActive ? "Đang bật" : "Tạm tắt"}
        </Tag>
      ),
    },
    {
      key: "action",
      title: "Thao tác",
      className: "text-right",
      render: (record) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="text-primary hover:bg-slate-100 hover:text-primary/80"
            icon={<FaEye size={14} />}
            onClick={() => setSelectedZone(record)}
            title="Xem chi tiết"
            aria-label="Xem chi tiết"
          />
          <Button
            variant="ghost"
            size="icon"
            className="text-amber-600 hover:bg-amber-50 hover:text-amber-700"
            icon={<FaEdit size={14} />}
            onClick={() => setEditZone(record)}
            title="Chỉnh sửa"
            aria-label="Chỉnh sửa"
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageTitle
        title="Quản lý khu vực"
        subtitle="Theo dõi phân quyền quản trị viên phụ trách và trạng thái điều phối cứu hộ theo từng khu vực."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              icon={<FaRedo className={isFetching ? "animate-spin" : ""} />}
              onClick={() => refetch()}
              disabled={isFetching}
            >
              Làm mới
            </Button>

            <Button
              variant="primary"
              size="sm"
              icon={<FaPlus size={12} />}
              onClick={() => setCreateModalOpen(true)}
            >
              Tạo khu vực
            </Button>
          </>
        }
      />

      {/* Filter Card */}
      <Section>
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {/* User Filter Dropdown */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Người quản trị hệ thống
              </label>
              <div className="relative">
                <FormField as="select"
                  value={userIdFilter}
                  onChange={(e) => {
                    setUserIdFilter(e.target.value);
                    setPage(0);
                  }}
                  disabled={isLoadingUsers && allUserOptions.length === 0}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-text outline-none transition-colors focus:border-secondary focus:ring-1 focus:ring-secondary disabled:bg-slate-50 disabled:text-slate-400"
                >
                  <option value="">Tất cả người quản trị</option>
                  {allUserOptions.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name}
                    </option>
                  ))}
                  {userIdFilter && !allUserOptions.some((u) => u.id === userIdFilter) && (
                    <option value={userIdFilter}>Người quản trị đang chọn</option>
                  )}
                </FormField>
              </div>
            </div>

            {/* Status Filter */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Trạng thái vận hành
              </label>
              <FormField as="select"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as LocationStatus | "ALL");
                  setPage(0);
                }}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-text outline-none transition-colors focus:border-secondary focus:ring-1 focus:ring-secondary"
              >
                <option value="ALL">Tất cả trạng thái</option>
                <option value="ACTIVE">Hoạt động bình thường</option>
                <option value="ISOLATE">Bị cô lập</option>
                <option value="OVERLOADED">Quá tải cứu hộ</option>
                <option value="DISABLED">Tạm dừng vận hành</option>
              </FormField>
            </div>

            {/* Active Filter */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Kích hoạt hệ thống
              </label>
              <FormField as="select"
                value={activeFilter}
                onChange={(e) => {
                  setActiveFilter(e.target.value as "ALL" | "TRUE" | "FALSE");
                  setPage(0);
                }}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-text outline-none transition-colors focus:border-secondary focus:ring-1 focus:ring-secondary"
              >
                <option value="ALL">Tất cả</option>
                <option value="TRUE">Đang bật</option>
                <option value="FALSE">Tạm tắt</option>
              </FormField>
            </div>
          </div>

          {(statusFilter !== "ALL" || activeFilter !== "ALL" || userIdFilter.trim()) && (
            <div className="flex justify-end">
              <Button
                variant="unstyled"
                type="button"
                onClick={handleResetFilter}
                className="text-xs font-medium text-danger hover:underline"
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
            <FaRedo className="animate-spin text-2xl text-secondary" />
            <p className="mt-3 text-sm">Đang tải danh sách khu vực điều phối...</p>
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <FaExclamationTriangle className="text-3xl text-danger" />
            <h3 className="mt-3 text-base font-semibold text-text">
              Lỗi khi tải dữ liệu khu vực
            </h3>
            <p className="mt-1 text-sm text-slate-500 max-w-sm">
              {error instanceof Error ? error.message : "Vui lòng kiểm tra lại kết nối hoặc thử lại."}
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
            <FaLayerGroup className="text-3xl text-slate-300" />
            <h3 className="mt-3 text-base font-semibold text-slate-700">
              Không tìm thấy khu vực nào
            </h3>
            <p className="mt-1 text-sm text-slate-400 max-w-sm">
              Không có bản ghi khu vực nào khớp với điều kiện lọc hiện tại.
            </p>
            <Button variant="unstyled"
              type="button"
              onClick={handleResetFilter}
              className="mt-3 text-xs font-semibold text-secondary hover:underline"
            >
              Xóa bộ lọc
            </Button>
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
              itemLabel="khu vực"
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

      {/* Modal: Chi tiết khu vực & Bản đồ ranh giới */}
      <ZoneDetailModal
        open={Boolean(selectedZone)}
        zone={selectedZone}
        onClose={() => setSelectedZone(null)}
        onEdit={(zoneToEdit) => {
          setSelectedZone(null);
          setEditZone(zoneToEdit);
        }}
      />

      {/* Modal: Tạo mới khu vực điều phối */}
      <CreateZoneModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
      />

      {/* Modal: Chỉnh sửa khu vực điều phối (userId, name, radiusMeters, status, isActive) */}
      <EditZoneModal
        open={Boolean(editZone)}
        zone={editZone}
        onClose={() => setEditZone(null)}
      />
    </div>
  );
}
