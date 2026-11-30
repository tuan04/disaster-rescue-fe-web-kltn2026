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
  DataTable,
  type DataTableColumn,
  TableActions,
} from "@/components/ui/admin/AdminUi";
import Section from "@/components/ui/common/Section";
import ItemFormModal from "@/components/admin/ItemFormModal";
import ItemDetailModal from "@/components/admin/ItemDetailModal";
import Modal from "@/components/ui/common/Modal";
import FormField from "@/components/ui/common/FormField";
import Pagination from "@/components/ui/common/Pagination";
import { deleteItem, getItems } from "@/services/item";
import {
  itemUnitLabels,
  type ItemFilterParams,
  type ItemResponse,
} from "@/types/item";
import Button from "@/components/ui/common/Button";
import PageTitle from "@/components/ui/common/PageTitle";
import Tag from "@/components/ui/common/Tag";

interface ItemTableRow extends ItemResponse {
  key: string;
}

export default function Items() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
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
        <Tag tone="info">
          {itemUnitLabels[record.unit] || record.unit}
        </Tag>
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
      <PageTitle
        title="Danh mục Vật tư Cứu trợ"
        subtitle="Quản lý các loại nhu yếu phẩm, trang thiết bị y tế và phương tiện cứu trợ trong toàn hệ thống."
        actions={
          <>
            <Button
              variant="outline"
              icon={<FaWarehouse size={13} className="text-secondary" />}
              onClick={() => navigate("/admin/warehouses")}
            >
              Quản lý kho cứu trợ
            </Button>

            <Button
              variant="primary"
              icon={<FaPlus size={13} />}
              onClick={() => {
                setEditingItem(null);
                setFormModalOpen(true);
              }}
            >
              Thêm vật tư mới
            </Button>
          </>
        }
      />

      {/* Filter and Action Bar */}
      <Section padding="none" className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-1 items-center max-w-md"
          >
            <FormField
              type="text"
              fieldSize="sm"
              containerClassName="w-full"
              icon={<FaSearch size={13} />}
              rightSlot={
                searchKeyword ? (
                  <Button
                    variant="unstyled"
                    type="button"
                    onClick={handleResetSearch}
                    className="text-xs text-text-muted hover:text-text"
                  >
                    Xóa
                  </Button>
                ) : undefined
              }
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder="Tìm kiếm theo mã hoặc tên vật tư..."
              className="bg-surface dark:border-white/10"
            />
          </form>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={<FaRedo size={12} />}
              onClick={() => refetch()}
              disabled={isLoading}
            >
              Làm mới
            </Button>
          </div>
        </div>

        {/* Table content */}
        <div>
          {isLoading ? (
            <div className="flex h-48 items-center justify-center px-5">
              <span className="text-sm text-text-muted">Đang tải dữ liệu vật tư...</span>
            </div>
          ) : isError ? (
            <div className="flex h-48 items-center justify-center px-5">
              <span className="text-sm text-danger">Có lỗi khi tải danh sách vật tư. Vui lòng thử lại.</span>
            </div>
          ) : rows.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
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

        {totalElements > 0 && (
          <Pagination
            page={page}
            size={size}
            totalPages={totalPages}
            totalElements={totalElements}
            currentCount={items.length}
            itemLabel="vật tư"
            loading={isLoading}
            onPageChange={setPage}
            onSizeChange={(nextSize) => {
              setSize(nextSize);
              setPage(0);
            }}
          />
        )}
      </Section>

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
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDeletingItem(null)}
                disabled={deleteMutation.isPending}
              >
                Hủy
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="bg-danger hover:bg-danger/90"
                onClick={() => deleteMutation.mutate(deletingItem.id)}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending ? "Đang xóa..." : "Xác nhận xóa"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
