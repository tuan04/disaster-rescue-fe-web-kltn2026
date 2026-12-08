import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  FaBoxes,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaPlus,
  FaRedo,
  FaWarehouse,
} from "react-icons/fa";

import {
  DataTable,
  type DataTableColumn,
  TableActions,
} from "@/components/ui/admin/AdminUi";
import Section from "@/components/ui/common/Section";
import CreateStrategicPointModal from "@/components/admin/CreateStrategicPointModal";
import EditStrategicPointModal from "@/components/admin/EditStrategicPointModal";
import StrategicPointDetailModal, {
  type StrategicPointRow,
} from "@/components/admin/StrategicPointDetailModal";
import { getStrategicPoints } from "@/services/dispatch";
import { getAllLocations } from "@/services/location";
import { useCoordinatorZones, type ScopeFilter } from "@/hooks/useCoordinatorZones";
import type {
  MapPointDetailRes,
  StrategicPointsFilterRequest,
} from "@/types/mapPoint";
import Button from "@/components/ui/common/Button";
import FormField from "@/components/ui/common/FormField";
import PageTitle from "@/components/ui/common/PageTitle";
import Pagination from "@/components/ui/common/Pagination";
import Tag from "@/components/ui/common/Tag";

export default function Warehouses() {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  // Filters: luôn cố định pointType = "WARE_HOUSE"
  const [filter, setFilter] = useState<StrategicPointsFilterRequest>({
    pointType: "WARE_HOUSE",
    locationId: undefined,
    fromTime: "",
    toTime: "",
  });

  // Selected point for detail modal (quản lý tồn kho)
  const [selectedPoint, setSelectedPoint] = useState<StrategicPointRow | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editPoint, setEditPoint] = useState<MapPointDetailRes | null>(null);
  const { isAdmin, isCoordinator, myLocationIds, canManageInScope } = useCoordinatorZones();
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

  // Fetch locations for filter
  const { data: locations = [] } = useQuery({
    queryKey: ["locations"],
    queryFn: getAllLocations,
    staleTime: 5 * 60 * 1000,
  });

  // Fetch list of warehouses
  const {
    data: pageData,
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["admin-warehouses", effectiveFilter, page, size],
    queryFn: () => getStrategicPoints(effectiveFilter, page, size),
  });

  const content = pageData?.content ?? [];
  const totalElements = pageData?.totalElements ?? 0;
  const totalPages = pageData?.totalPages ?? 1;

  // Map to table rows
  const rows: StrategicPointRow[] = useMemo(() => {
    return content
      .filter((point) => {
        if (!isCoordinator || scopeFilter === "ALL") return true;
        const inScope = canManageInScope(point.locationId);
        return scopeFilter === "IN_SCOPE" ? inScope : !inScope;
      })
      .map((point) => {
      const name = point.pointType === "WARE_HOUSE" ? point.detail.name || "Kho cứu trợ" : "Kho cứu trợ";
      const phone = point.pointType === "WARE_HOUSE" ? point.detail.managerPhone || "-" : "-";
      const isActive = point.pointType === "WARE_HOUSE" ? point.detail.isActive : true;

      return {
        key: point.id,
        id: point.id,
        name,
        address: point.address || "Chưa cập nhật địa chỉ",
        phone,
        pointType: "WARE_HOUSE" as const,
        subTypeLabel: "Kho cứu trợ",
        status: isActive ? "Đang hoạt động" : "Tạm dừng",
        statusTone: isActive ? "success" : "default",
        raw: point,
      };
    });
  }, [content, isCoordinator, scopeFilter, canManageInScope]);

  const columns: DataTableColumn<StrategicPointRow>[] = [
    {
      key: "name",
      title: "Tên kho cứu trợ",
      render: (record) => (
        <div className="flex items-center gap-3">
          <div>
            <span className="font-semibold text-slate-900">{record.name}</span>
            {record.raw.pointType === "WARE_HOUSE" && (
              <div className="mt-1 text-xs text-slate-500 select-all">{record.raw.detail.code || "Chưa có mã"}</div>
            )}
          </div>
        </div>
      ),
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
      title: "Thủ kho / Liên hệ",
      render: (record) => {
        if (record.phone === "-") {
          return <span className="text-slate-400">Chưa cập nhật</span>;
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
      render: (record) => (
        <Tag tone={record.statusTone}>{record.status}</Tag>
      ),
    },
    {
      key: "actions",
      title: "Thao tác",
      className: "text-right",
      render: (record) => (
        <TableActions
          align="right"
          showView={true}
          viewLabel="Xem tồn kho"
          onView={() => setSelectedPoint(record)}
          showEdit={canManageInScope(record.raw.locationId)}
          editLabel="Chỉnh sửa"
          onEdit={() => setEditPoint(record.raw)}
          showDelete={false}
        />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Page Header */}
      <PageTitle
        title="Quản lý Kho Cứu Trợ"
        subtitle="Danh sách các Điểm tiếp nhận & phân phối dã chiến (FDP), nhập hàng và quản lý tồn kho vật tư cứu trợ."
        actions={
          <>
            {isAdmin && (
              <Button
                variant="outline"
                size="sm"
                icon={<FaBoxes size={12} />}
                onClick={() => navigate("/admin/items")}
              >
                Danh mục vật tư
              </Button>
            )}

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
              Tạo kho mới
            </Button>
          </>
        }
      />

      {/* Filter Card */}
      <Section>
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
          </div>

          {(filter.locationId || (isCoordinator && scopeFilter !== "IN_SCOPE")) && (
            <div className="flex justify-end">
              <Button
                variant="unstyled"
                type="button"
                onClick={() => {
                  setFilter((p) => ({ ...p, locationId: undefined }));
                  setScopeFilter("IN_SCOPE");
                  setPage(0);
                }}
                className="text-xs font-medium text-rose-600 hover:underline"
              >
                Xóa bộ lọc
              </Button>
            </div>
          )}
        </div>
      </Section>

      {/* Table View */}
      <Section padding="none" className="overflow-hidden">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center px-5 py-16 text-slate-400">
            <FaRedo className="animate-spin text-2xl text-cyan-700" />
            <p className="mt-3 text-sm">Đang tải danh sách kho cứu trợ...</p>
          </div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <FaWarehouse className="text-3xl text-slate-300" />
            <h3 className="mt-3 text-base font-semibold text-slate-700">
              Chưa có kho cứu trợ nào
            </h3>
            <p className="mt-1 text-sm text-slate-400 max-w-sm">
              Bạn có thể tạo điểm kho mới để nhập hàng và quản lý tồn kho vật phẩm cứu trợ.
            </p>
            <Button
              variant="primary"
              size="sm"
              className="mt-4"
              icon={<FaPlus size={11} />}
              onClick={() => setCreateModalOpen(true)}
            >
              Tạo kho mới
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
              itemLabel="kho"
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

      {/* Modal: Chi tiết kho & Tồn kho */}
      <StrategicPointDetailModal
        open={Boolean(selectedPoint)}
        point={selectedPoint}
        onClose={() => setSelectedPoint(null)}
        onEdit={(pointToEdit) => {
          setSelectedPoint(null);
          setEditPoint(pointToEdit);
        }}
      />

      {/* Modal: Tạo kho mới */}
      <CreateStrategicPointModal
        open={createModalOpen}
        fixedCategory="WARE_HOUSE"
        onClose={() => setCreateModalOpen(false)}
      />

      {/* Modal: Chỉnh sửa kho */}
      <EditStrategicPointModal
        open={Boolean(editPoint)}
        point={editPoint}
        onClose={() => setEditPoint(null)}
      />
    </div>
  );
}
