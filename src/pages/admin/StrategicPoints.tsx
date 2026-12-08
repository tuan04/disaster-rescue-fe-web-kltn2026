import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useCoordinatorZones, type ScopeFilter } from "@/hooks/useCoordinatorZones";
import {
  FaEdit,
  FaExclamationTriangle,
  FaEye,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaPlus,
  FaRedo,
  FaWarehouse,
} from "react-icons/fa";

import {
  DataTable,
  type DataTableColumn,
} from "@/components/ui/admin/AdminUi";
import Section from "@/components/ui/common/Section";
import CreateStrategicPointModal from "@/components/admin/CreateStrategicPointModal";
import EditStrategicPointModal from "@/components/admin/EditStrategicPointModal";
import StrategicPointDetailModal, {
  getPointTypeIcon,
  type StrategicPointRow,
} from "@/components/admin/StrategicPointDetailModal";
import {
  hazardTypeLabel,
  pointTypeLabel,
  safePointTypeLabel,
} from "@/contants/mapPointLables";
import { getStrategicPoints } from "@/services/dispatch";
import { getAllLocations } from "@/services/location";
import type {
  HazardType,
  MapPointDetailRes,
  SafePointType,
  StrategicPointsFilterRequest,
} from "@/types/mapPoint";
import Button from "@/components/ui/common/Button";
import FormField from "@/components/ui/common/FormField";
import PageTitle from "@/components/ui/common/PageTitle";
import Pagination from "@/components/ui/common/Pagination";
import Tag from "@/components/ui/common/Tag";

const mapDetailToRow = (point: MapPointDetailRes): StrategicPointRow => {
  let name = "";
  let phone = "-";
  let status = "Đang hoạt động";
  let statusTone: "success" | "danger" | "warning" | "default" = "success";
  let subTypeLabel: string | undefined = undefined;

  if (point.pointType === "SAFE_ZONE") {
    name = point.detail.name || "Điểm an toàn";
    phone = point.detail.contactPhone || "-";
    subTypeLabel = safePointTypeLabel[point.detail.safePointType] || point.detail.safePointType;
    if (!point.detail.isActive) {
      status = "Tạm dừng";
      statusTone = "default";
    } else {
      status = "Đang hoạt động";
      statusTone = "success";
    }
  } else if (point.pointType === "WARE_HOUSE") {
    name = point.detail.name || "Kho cứu trợ";
    phone = point.detail.managerPhone || "-";
    subTypeLabel = "Kho cứu trợ";
    if (!point.detail.isActive) {
      status = "Tạm dừng";
      statusTone = "default";
    } else {
      status = "Đang hoạt động";
      statusTone = "success";
    }
  } else if (point.pointType === "HAZARD") {
    name = hazardTypeLabel[point.detail.hazardType] || "Hiểm họa";
    phone = "-";
    subTypeLabel = "Điểm hiểm họa";
    if (point.detail.status === "RESOLVED") {
      status = "Đã xử lý";
      statusTone = "success";
    } else if (point.detail.status === "REJECTED") {
      status = "Đã từ chối";
      statusTone = "default";
    } else {
      status = "Đang cảnh báo";
      statusTone = "danger";
    }
  }

  return {
    key: point.id,
    id: point.id,
    name,
    address: point.address || "Chưa cập nhật địa chỉ",
    phone,
    pointType: point.pointType,
    subTypeLabel,
    status,
    statusTone,
    raw: point,
  };
};

export default function StrategicPoints() {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(5);

  // Filters matching StrategicPointsFilter
  const [filter, setFilter] = useState<StrategicPointsFilterRequest>({
    pointType: "ALL",
    locationId: undefined,
    safePointType: undefined,
    hazardType: undefined,
    fromTime: "",
    toTime: "",
  });

  // Selected point for detail modal
  const [selectedPoint, setSelectedPoint] = useState<StrategicPointRow | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editPoint, setEditPoint] = useState<MapPointDetailRes | null>(null);
  const { isCoordinator, myLocationIds, canManageInScope } = useCoordinatorZones();
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>("IN_SCOPE");

  const effectiveFilter = useMemo<StrategicPointsFilterRequest>(() => {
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

  // Fetch locations for filter dropdown
  const { data: locations = [] } = useQuery({
    queryKey: ["locations"],
    queryFn: getAllLocations,
    staleTime: 5 * 60 * 1000,
  });

  // Query API
  const {
    data: pageData,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["strategic-points", effectiveFilter, page, size],
    queryFn: () => getStrategicPoints(effectiveFilter, page, size),
  });

  const content = pageData?.content ?? [];
  const totalElements = pageData?.totalElements ?? 0;
  const totalPages = pageData?.totalPages ?? 1;

  const rows: StrategicPointRow[] = content
    .filter((point) => {
      if (!isCoordinator || scopeFilter === "ALL") return true;
      const inScope = canManageInScope(point.locationId);
      return scopeFilter === "IN_SCOPE" ? inScope : !inScope;
    })
    .map(mapDetailToRow);

  const handleResetFilter = () => {
    setFilter({
      pointType: "ALL",
      locationId: undefined,
      safePointType: undefined,
      hazardType: undefined,
      fromTime: "",
      toTime: "",
    });
    setScopeFilter("IN_SCOPE");
    setPage(0);
  };

  const columns: DataTableColumn<StrategicPointRow>[] = [
    {
      key: "name",
      title: "Tên cơ sở / Điểm",
      render: (record) => {
        const subType =
          record.raw.pointType === "SAFE_ZONE"
            ? record.raw.detail.safePointType
            : undefined;

        return (
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50">
              {getPointTypeIcon(record.pointType, subType)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-900">{record.name}</span>
            {(record.raw.pointType === "WARE_HOUSE" || record.raw.pointType === "SAFE_ZONE" || record.raw.pointType === "HAZARD") && (
              <div className="mt-1 text-xs text-slate-500 select-all">{record.raw.detail.code || "Chưa có mã"}</div>
            )}
                {record.subTypeLabel && (
                  <Tag tone="default">
                    {record.subTypeLabel}
                  </Tag>
                )}
              </div>
              <span className="text-xs text-slate-400">
                {pointTypeLabel[record.pointType] || record.pointType}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      key: "address",
      title: "Địa chỉ",
      render: (record) => (
        <div className="max-w-md">
          <div className="flex items-start gap-1.5 text-sm text-slate-700">
            <FaMapMarkerAlt className="mt-1 shrink-0 text-slate-400" size={12} />
            <span>{record.address}</span>
          </div>
          <div className="mt-0.5 pl-4 text-xs text-slate-400">
            {record.raw.latitude.toFixed(5)}, {record.raw.longitude.toFixed(5)}
          </div>
        </div>
      ),
    },
    {
      key: "phone",
      title: "Số điện thoại",
      render: (record) => {
        if (record.phone === "-") {
          return <span className="text-slate-400">-</span>;
        }
        return (
          <a
            href={`tel:${record.phone}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-cyan-700 hover:underline"
          >
            <FaPhoneAlt size={11} className="text-cyan-600" />
            <span>{record.phone}</span>
          </a>
        );
      },
    },
    {
      key: "status",
      title: "Trạng thái",
      render: (record) => {
        const resolveVotes =
          record.raw.pointType === "HAZARD"
            ? (record.raw.detail.resolveVoteCount ?? 0)
            : 0;
        const showVoteBadge =
          record.raw.pointType === "HAZARD" &&
          record.raw.detail.status === "ACTIVE" &&
          resolveVotes > 0;

        return (
          <div className="flex flex-col items-start gap-1">
            <Tag tone={record.statusTone}>{record.status}</Tag>
            {showVoteBadge && (
              <Tag tone="warning">{resolveVotes} báo hết nguy hiểm</Tag>
            )}
          </div>
        );
      },
    },
    {
      key: "actions",
      title: "Hành động",
      className: "text-right",
      render: (record) => (
        <div className="flex items-center justify-end gap-1">
          {record.raw.pointType === "WARE_HOUSE" ? (
            <Button
              variant="ghost"
              size="icon"
              className="text-cyan-700 hover:bg-cyan-50 hover:text-cyan-800"
              icon={<FaWarehouse size={14} />}
              onClick={() => setSelectedPoint(record)}
              title="Xem tồn kho vật tư"
              aria-label="Xem tồn kho vật tư"
            />
          ) : (
            <Button
              variant="ghost"
              size="icon"
              className="text-primary hover:bg-slate-100 hover:text-primary/80"
              icon={<FaEye size={14} />}
              onClick={() => setSelectedPoint(record)}
              title="Xem chi tiết"
              aria-label="Xem chi tiết"
            />
          )}
          {record.raw.pointType !== "SOS" && canManageInScope(record.raw.locationId) && (
            <Button
              variant="ghost"
              size="icon"
              className="text-amber-600 hover:bg-amber-50 hover:text-amber-700"
              icon={<FaEdit size={14} />}
              onClick={() => setEditPoint(record.raw)}
              title="Chỉnh sửa"
              aria-label="Chỉnh sửa"
            />
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Page Header */}
      <PageTitle
        title="Quản lý Điểm Chiến Lược"
        subtitle="Danh sách các Kho cứu trợ, Trung tâm sơ tán, Trạm y tế và Điểm hiểm họa trên hệ thống."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              icon={<FaRedo className={isFetching ? "animate-spin" : ""} size={12} />}
              onClick={() => refetch()}
            >
              Làm mới
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<FaPlus size={12} />}
              onClick={() => setCreateModalOpen(true)}
            >
              Tạo điểm mới
            </Button>
          </>
        }
      />

      {/* Filters Card */}
      <Section>
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {/* Filter: pointType */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Loại điểm
              </label>
              <FormField as="select"
                value={filter.pointType || "ALL"}
                onChange={(e) => {
                  setFilter((prev) => ({
                    ...prev,
                    pointType: e.target.value,
                    safePointType: undefined,
                    hazardType: undefined,
                  }));
                  setPage(0);
                }}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
              >
                <option value="ALL">Tất cả loại điểm</option>
                <option value="SAFE_ZONE">Điểm an toàn</option>
                <option value="WARE_HOUSE">Kho cứu trợ</option>
                <option value="HAZARD">Điểm nguy hiểm</option>
              </FormField>
            </div>

            {/* Filter: locationId */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Khu vực quản lý
              </label>
              <FormField as="select"
                value={filter.locationId || ""}
                onChange={(e) => {
                  const val = e.target.value || undefined;
                  setFilter((prev) => ({ ...prev, locationId: val }));
                  setPage(0);
                }}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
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
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                >
                  <option value="ALL">Tất cả phạm vi</option>
                  <option value="IN_SCOPE">Thuộc quyền quản lý</option>
                  <option value="OUT_OF_SCOPE">Ngoài phạm vi</option>
                </FormField>
              </div>
            )}

            {/* Filter: safePointType (if SAFE_ZONE or ALL) */}
            {(!filter.pointType || filter.pointType === "ALL" || filter.pointType === "SAFE_ZONE") && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Phân loại điểm an toàn
                </label>
                <FormField as="select"
                  value={filter.safePointType || ""}
                  onChange={(e) => {
                    const val = e.target.value as SafePointType || undefined;
                    setFilter((prev) => ({ ...prev, safePointType: val }));
                    setPage(0);
                  }}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                >
                  <option value="">Tất cả điểm an toàn</option>
                  <option value="EVACUATION_CENTER">Trung tâm sơ tán</option>
                  <option value="MEDICAL_STATION">Trạm y tế</option>
                  <option value="TEMPORARY_CAMP">Trại tạm</option>
                  <option value="WATER_STATION">Trạm cấp nước</option>
                </FormField>
              </div>
            )}

            {/* Filter: hazardType (if HAZARD or ALL) */}
            {(!filter.pointType || filter.pointType === "ALL" || filter.pointType === "HAZARD") && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Loại hiểm họa
                </label>
                <FormField as="select"
                  value={filter.hazardType || ""}
                  onChange={(e) => {
                    const val = e.target.value as HazardType || undefined;
                    setFilter((prev) => ({ ...prev, hazardType: val }));
                    setPage(0);
                  }}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                >
                  <option value="">Tất cả hiểm họa</option>
                  <option value="FALLEN_TREE">Cây đổ</option>
                  <option value="LANDSLIDE">Sạt lở</option>
                  <option value="FLOOD_DEEP">Ngập sâu</option>
                  <option value="POWER_LINE_DOWN">Đứt đường điện</option>
                </FormField>
              </div>
            )}

            {/* Filter: fromTime */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Từ thời gian
              </label>
              <FormField
                type="datetime-local"
                value={filter.fromTime || ""}
                onChange={(e) => {
                  setFilter((prev) => ({ ...prev, fromTime: e.target.value }));
                  setPage(0);
                }}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
              />
            </div>

            {/* Filter: toTime */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Đến thời gian
              </label>
              <FormField
                type="datetime-local"
                value={filter.toTime || ""}
                onChange={(e) => {
                  setFilter((prev) => ({ ...prev, toTime: e.target.value }));
                  setPage(0);
                }}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
              />
            </div>
          </div>

          {(filter.pointType !== "ALL" ||
            filter.locationId ||
            filter.safePointType ||
            filter.hazardType ||
            filter.fromTime ||
            filter.toTime ||
            (isCoordinator && scopeFilter !== "IN_SCOPE")) && (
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
            <FaRedo className="animate-spin text-2xl" />
            <p className="mt-3 text-sm">Đang tải dữ liệu điểm chiến lược...</p>
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <FaExclamationTriangle className="text-3xl text-rose-500" />
            <h3 className="mt-3 text-base font-semibold text-slate-800">
              Lỗi khi tải dữ liệu điểm chiến lược
            </h3>
            <p className="mt-1 text-sm text-slate-500 max-w-sm">
              {error instanceof Error ? error.message : "Vui lòng kiểm tra kết nối mạng hoặc thử lại."}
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
            <FaMapMarkerAlt className="text-3xl text-slate-300" />
            <h3 className="mt-3 text-base font-semibold text-slate-700">
              Không có điểm chiến lược nào
            </h3>
            <p className="mt-1 text-sm text-slate-400 max-w-sm">
              Không tìm thấy bản ghi nào khớp với điều kiện lọc hiện tại.
            </p>
            <Button variant="unstyled"
              type="button"
              onClick={handleResetFilter}
              className="mt-3 text-xs font-semibold text-cyan-700 hover:underline"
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
              itemLabel="điểm"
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

      {/* Modal: Xem chi tiết điểm chiến lược */}
      <StrategicPointDetailModal
        open={Boolean(selectedPoint)}
        point={selectedPoint}
        onClose={() => setSelectedPoint(null)}
        onEdit={(pointToEdit) => {
          setSelectedPoint(null);
          setEditPoint(pointToEdit);
        }}
      />

      {/* Modal: Tạo điểm chiến lược mới */}
      <CreateStrategicPointModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
      />

      {/* Modal: Chỉnh sửa điểm chiến lược */}
      <EditStrategicPointModal
        open={Boolean(editPoint)}
        point={editPoint}
        onClose={() => setEditPoint(null)}
      />
    </div>
  );
}
