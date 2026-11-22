import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  FaBoxes,
  FaFilter,
  FaMapMarkedAlt,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaPlus,
  FaRedo,
  FaThList,
  FaWarehouse,
} from "react-icons/fa";

import {
  AdminButton,
  AdminCard,
  DataTable,
  type DataTableColumn,
  StatusTag,
  TableActions,
} from "@/components/ui/admin/AdminUi";
import CreateStrategicPointModal from "@/components/admin/CreateStrategicPointModal";
import EditStrategicPointModal from "@/components/admin/EditStrategicPointModal";
import StrategicPointDetailModal, {
  type StrategicPointRow,
} from "@/components/admin/StrategicPointDetailModal";
import GisBoundaryMap, { type GisMapMarker } from "@/components/admin/GisMap";
import { getStrategicPoints } from "@/services/dispatch";
import { getAllLocations } from "@/services/location";
import type {
  MapPointDetailRes,
  StrategicPointsFilterRequest,
} from "@/types/mapPoint";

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

  // Selected point for detail modal (quản lý tồn kho & cấp phát)
  const [selectedPoint, setSelectedPoint] = useState<StrategicPointRow | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editPoint, setEditPoint] = useState<MapPointDetailRes | null>(null);

  // View mode: table or map
  const [viewMode, setViewMode] = useState<"table" | "map">("table");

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
    queryKey: ["admin-warehouses", filter, page, size],
    queryFn: () => getStrategicPoints(filter, page, size),
  });

  const content = pageData?.content ?? [];
  const totalElements = pageData?.totalElements ?? 0;
  const totalPages = pageData?.totalPages ?? 1;

  // Map to table rows
  const rows: StrategicPointRow[] = useMemo(() => {
    return content.map((point) => {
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
  }, [content]);

  // Markers for GIS map
  const mapMarkers: GisMapMarker[] = useMemo(() => {
    return rows.map((row) => ({
      id: row.id,
      latitude: row.raw.latitude,
      longitude: row.raw.longitude,
      title: row.name,
      subtitle: "Kho cứu trợ dã chiến",
      pointType: "WARE_HOUSE",
      status: row.status,
      statusTone: row.statusTone,
      address: row.address,
      phone: row.phone,
      onSelect: () => setSelectedPoint(row),
    }));
  }, [rows]);

  const columns: DataTableColumn<StrategicPointRow>[] = [
    {
      key: "name",
      title: "Tên kho cứu trợ",
      render: (record) => (
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-cyan-200 bg-cyan-50 text-cyan-700">
            <FaWarehouse size={18} />
          </div>
          <div>
            <span className="font-semibold text-slate-900">{record.name}</span>
            {record.raw.pointType === "WARE_HOUSE" && (
              <div className="mt-1 font-mono text-xs text-slate-500 select-all">{record.raw.detail.code || "Chưa có mã"}</div>
            )}
            <div className="text-xs text-slate-400">Điểm tiếp nhận & phân phối dã chiến (FDP)</div>
          </div>
        </div>
      ),
    },
    {
      key: "address",
      title: "Địa chỉ & Tọa độ",
      render: (record) => (
        <div className="max-w-md">
          <div className="flex items-start gap-1.5 text-sm text-slate-700">
            <FaMapMarkerAlt className="mt-1 shrink-0 text-slate-400" size={12} />
            <span>{record.address}</span>
          </div>
          <div className="mt-0.5 pl-4 font-mono text-xs text-slate-400">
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
            className="inline-flex items-center gap-1.5 font-mono text-sm font-medium text-cyan-700 hover:underline"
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
        <StatusTag tone={record.statusTone}>{record.status}</StatusTag>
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
          viewLabel="Tồn kho & Cấp phát"
          onView={() => setSelectedPoint(record)}
          showEdit={true}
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <FaWarehouse className="text-cyan-700" size={20} />
            <h2 className="text-title font-bold text-slate-900">
              Quản lý Kho Cứu Trợ
            </h2>
          </div>
          <p className="mt-0.5 text-sm text-slate-500">
            Danh sách các Điểm tiếp nhận & phân phối dã chiến (FDP), quản lý tồn kho và cấp phát vật tư cho đội cứu hộ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Switcher Table / Map */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-white p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                viewMode === "table"
                  ? "bg-cyan-700 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <FaThList size={11} />
              <span>Danh sách</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("map")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                viewMode === "map"
                  ? "bg-cyan-700 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <FaMapMarkedAlt size={11} />
              <span>Bản đồ kho</span>
            </button>
          </div>

          <AdminButton
            variant="outline"
            size="sm"
            icon={<FaBoxes size={12} />}
            onClick={() => navigate("/admin/items")}
          >
            Danh mục vật tư
          </AdminButton>

          <AdminButton
            variant="outline"
            size="sm"
            icon={<FaRedo className={isFetching ? "animate-spin" : ""} size={12} />}
            onClick={() => refetch()}
          >
            Làm mới
          </AdminButton>

          <AdminButton
            variant="primary"
            size="sm"
            icon={<FaPlus size={12} />}
            onClick={() => setCreateModalOpen(true)}
          >
            Tạo kho mới
          </AdminButton>
        </div>
      </div>

      {/* Filter Card */}
      <AdminCard>
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            <FaFilter size={12} />
            <span>Lọc kho theo khu vực quản lý</span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Khu vực quản lý
              </label>
              <select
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
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1 text-xs text-slate-400">
            <span>
              Tổng số điểm kho: <strong className="text-slate-700">{totalElements}</strong> kho
            </span>
            {filter.locationId && (
              <button
                type="button"
                onClick={() => {
                  setFilter((p) => ({ ...p, locationId: undefined }));
                  setPage(0);
                }}
                className="text-xs font-medium text-rose-600 hover:underline"
              >
                Xóa bộ lọc khu vực
              </button>
            )}
          </div>
        </div>
      </AdminCard>

      {/* Map View */}
      {viewMode === "map" && (
        <AdminCard>
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-sm font-bold text-slate-800">
                Vị trí các kho cứu trợ trên bản đồ ({mapMarkers.length} điểm)
              </span>
              <span className="text-xs text-slate-500">
                Bấm vào kho trên bản đồ để xem tồn kho và cấp phát
              </span>
            </div>

            <GisBoundaryMap
              markers={mapMarkers}
              readOnly={true}
              autoFit={true}
              height={520}
              hideHeader={true}
            />
          </div>
        </AdminCard>
      )}

      {/* Table View */}
      {viewMode === "table" && (
        <AdminCard>
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400">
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
                Bạn có thể tạo điểm kho mới để quản lý tập kết vật phẩm và cấp phát cho các đội cứu hộ.
              </p>
              <AdminButton
                variant="primary"
                size="sm"
                className="mt-4"
                icon={<FaPlus size={11} />}
                onClick={() => setCreateModalOpen(true)}
              >
                Tạo kho mới
              </AdminButton>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <DataTable columns={columns} rows={rows} />

              {/* Pagination */}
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
                  </select>
                  <span className="ml-2">
                    Hiển thị {rows.length > 0 ? page * size + 1 : 0} -{" "}
                    {Math.min((page + 1) * size, totalElements)} trên {totalElements} kho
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
      )}

      {/* Modal: Chi tiết kho, Tồn kho & Cấp phát */}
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
