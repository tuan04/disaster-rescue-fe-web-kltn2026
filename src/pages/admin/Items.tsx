import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  FaBoxes,
  FaImage,
  FaPlus,
  FaRedo,
  FaSearch,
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
import ItemFormModal from "@/components/admin/ItemFormModal";
import ItemDetailModal from "@/components/admin/ItemDetailModal";
import Modal from "@/components/ui/common/Modal";
import { deleteItem, getItems } from "@/services/item";
import {
  itemUnitLabels,
  type ItemFilterParams,
  type ItemResponse,
} from "@/types/item";

interface ItemTableRow extends ItemResponse {
  key: string;
}

export default function Items() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [size] = useState(10);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [debouncedKeyword, setDebouncedKeyword] = useState("");

  // Modals state
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewingItem, setViewingItem] = useState<ItemResponse | null>(null);
  const [editingItem, setEditingItem] = useState<ItemResponse | null>(null);
  const [deletingItem, setDeletingItem] = useState<ItemResponse | null>(null);

  const filterParams: ItemFilterParams = useMemo(() => {
    const params: ItemFilterParams = { page, size };
    if (debouncedKeyword.trim()) {
      params.keyword = debouncedKeyword.trim();
    }
    return params;
  }, [page, size, debouncedKeyword]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-items", filterParams],
    queryFn: () => getItems(filterParams),
  });

  const items = data?.content ?? [];
  const totalElements = data?.totalElements ?? 0;
  const totalPages = data?.totalPages ?? 0;

  const rows: ItemTableRow[] = useMemo(() => {
    return items.map((item) => ({
      ...item,
      key: item.id,
    }));
  }, [items]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDebouncedKeyword(searchKeyword);
    setPage(0);
  };

  const handleResetSearch = () => {
    setSearchKeyword("");
    setDebouncedKeyword("");
    setPage(0);
  };

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteItem(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-items"] });
      toast.success("Xóa vật tư thành công!");
      setDeletingItem(null);
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Có lỗi xảy ra khi xóa vật tư";
      toast.error(msg);
    },
  });

  const columns: DataTableColumn<ItemTableRow>[] = [
    {
      key: "image",
      title: "Hình ảnh",
      render: (record) => (
        <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-background dark:border-white/10">
          {record.imageUrl ? (
            <img
              src={record.imageUrl}
              alt={record.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <FaImage className="text-text-muted" size={18} />
          )}
        </div>
      ),
    },
    {
      key: "name",
      title: "Tên vật tư",
      render: (record) => (
        <div>
          <span className="font-semibold text-text">{record.name}</span>
          <div className="mt-0.5 text-[11px] font-mono text-text-muted">
            {record.code || "Chưa có mã"}
          </div>
        </div>
      ),
    },
    {
      key: "unit",
      title: "Đơn vị tính",
      render: (record) => (
        <StatusTag tone="info">
          {itemUnitLabels[record.unit] || record.unit}
        </StatusTag>
      ),
    },
    {
      key: "createdAt",
      title: "Ngày tạo",
      render: (record) => (
        <span className="text-xs text-text-muted">
          {record.createdAt
            ? new Date(record.createdAt).toLocaleDateString("vi-VN", {
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
              })
            : "-"}
        </span>
      ),
    },
    {
      key: "actions",
      title: "Thao tác",
      render: (record) => (
        <TableActions
          onView={() => {
            setViewingItem(record);
            setViewModalOpen(true);
          }}
          onEdit={() => {
            setEditingItem(record);
            setFormModalOpen(true);
          }}
          onDelete={() => setDeletingItem(record)}
        />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-title-md font-bold text-text flex items-center gap-2.5">
            <FaBoxes className="text-secondary" />
            <span>Danh mục Vật tư Cứu trợ</span>
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Quản lý các loại nhu yếu phẩm, trang thiết bị y tế và phương tiện cứu trợ trong toàn hệ thống.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <AdminButton
            variant="outline"
            icon={<FaWarehouse size={13} className="text-secondary" />}
            onClick={() => navigate("/admin/warehouses")}
          >
            Quản lý kho cứu trợ
          </AdminButton>

          <AdminButton
            variant="primary"
            icon={<FaPlus size={13} />}
            onClick={() => {
              setEditingItem(null);
              setFormModalOpen(true);
            }}
          >
            Thêm vật tư mới
          </AdminButton>
        </div>
      </div>

      {/* Filter and Action Bar */}
      <AdminCard>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <form
            onSubmit={handleSearchSubmit}
            className="relative flex flex-1 items-center max-w-md"
          >
            <input
              type="text"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder="Tìm kiếm theo mã hoặc tên vật tư..."
              className="h-9 w-full rounded-md border border-slate-300 bg-surface pl-9 pr-3 text-sm text-text outline-none transition-colors focus:border-secondary focus:ring-1 focus:ring-secondary dark:border-white/10"
            />
            <FaSearch
              className="absolute left-3 text-text-muted"
              size={13}
            />
            {searchKeyword && (
              <button
                type="button"
                onClick={handleResetSearch}
                className="absolute right-2.5 text-xs text-text-muted hover:text-text"
              >
                Xóa
              </button>
            )}
          </form>

          <div className="flex items-center gap-2">
            <AdminButton
              variant="outline"
              size="sm"
              icon={<FaRedo size={12} />}
              onClick={() => refetch()}
              disabled={isLoading}
            >
              Làm mới
            </AdminButton>
          </div>
        </div>

        {/* Table content */}
        <div className="mt-4">
          {isLoading ? (
            <div className="flex h-48 items-center justify-center">
              <span className="text-sm text-text-muted">Đang tải dữ liệu vật tư...</span>
            </div>
          ) : isError ? (
            <div className="flex h-48 items-center justify-center">
              <span className="text-sm text-danger">Có lỗi khi tải danh sách vật tư. Vui lòng thử lại.</span>
            </div>
          ) : rows.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <FaBoxes className="text-text-muted text-4xl" />
              <p className="mt-2 text-sm font-medium text-text">
                {debouncedKeyword
                  ? `Không tìm thấy vật tư nào khớp với "${debouncedKeyword}"`
                  : "Chưa có vật tư nào trong hệ thống"}
              </p>
              <p className="mt-1 text-xs text-text-muted">
                Bấm &quot;Thêm vật tư mới&quot; để bổ sung vào danh mục cứu trợ.
              </p>
            </div>
          ) : (
            <DataTable columns={columns} rows={rows} />
          )}
        </div>

        {/* Pagination footer */}
        {totalElements > 0 && (
          <div className="mt-4 flex flex-col gap-2 border-t border-slate-200 pt-3 sm:flex-row sm:items-center sm:justify-between dark:border-white/10">
            <span className="text-xs text-text-muted">
              Hiển thị <span className="font-semibold text-text">{items.length}</span> trên tổng số{" "}
              <span className="font-semibold text-text">{totalElements}</span> vật tư
            </span>

            <div className="flex items-center gap-2">
              <AdminButton
                variant="outline"
                size="sm"
                disabled={page === 0 || isLoading}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                Trang trước
              </AdminButton>
              <span className="text-xs font-medium text-text px-2">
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
        )}
      </AdminCard>

      {/* Form Modal (Create / Edit) */}
      <ItemFormModal
        open={formModalOpen}
        onClose={() => {
          setFormModalOpen(false);
          setEditingItem(null);
        }}
        item={editingItem}
      />

      {/* Detail Modal (View) */}
      <ItemDetailModal
        open={viewModalOpen}
        onClose={() => {
          setViewModalOpen(false);
          setViewingItem(null);
        }}
        item={viewingItem}
        onEdit={(item) => {
          setEditingItem(item);
          setFormModalOpen(true);
        }}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deletingItem)}
        title="Xác nhận xóa vật tư"
        size="sm"
        onClose={() => setDeletingItem(null)}
      >
        {deletingItem && (
          <div className="space-y-4">
            <p className="text-sm text-text">
              Bạn có chắc chắn muốn xóa vật tư{" "}
              <span className="font-bold text-danger">
                &quot;{deletingItem.name}&quot;
              </span>{" "}
              khỏi danh mục hệ thống không?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <AdminButton
                variant="outline"
                size="sm"
                onClick={() => setDeletingItem(null)}
                disabled={deleteMutation.isPending}
              >
                Hủy
              </AdminButton>
              <AdminButton
                variant="primary"
                size="sm"
                className="bg-danger hover:bg-danger/90"
                onClick={() => deleteMutation.mutate(deletingItem.id)}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending ? "Đang xóa..." : "Xác nhận xóa"}
              </AdminButton>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
