import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FaBoxes,
  FaCheck,
  FaMinus,
  FaPlus,
  FaRedo,
  FaTimes,
  FaWarehouse,
} from "react-icons/fa";

import {
  DataTable,
  type DataTableColumn,
  TableActions,
} from "@/components/ui/admin/AdminUi";
import AddWarehouseInventoryModal from "@/components/admin/AddWarehouseInventoryModal";
import Section from "@/components/ui/common/Section";
import {
  deleteWarehouseInventory,
  getWarehouseInventories,
  updateWarehouseInventories,
} from "@/services/inventory";
import { itemUnitLabels } from "@/types/item";
import type { WarehouseInventoryResponse } from "@/types/inventory";
import Button from "@/components/ui/common/Button";
import FormField from "@/components/ui/common/FormField";
import Tag from "@/components/ui/common/Tag";

type WarehouseInventoryRow = WarehouseInventoryResponse & { key: string };

interface WarehouseInventorySectionProps {
  warehouseId: string;
  warehouseName: string;
}

export default function WarehouseInventorySection({
  warehouseId,
  warehouseName,
}: WarehouseInventorySectionProps) {
  const queryClient = useQueryClient();

  const [addModalOpen, setAddModalOpen] = useState(false);

  // Draft state map: id -> quantity
  const [draftMap, setDraftMap] = useState<Record<string, number>>({});

  // Fetch inventories của kho
  const {
    data: inventories = [],
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["warehouse-inventories", warehouseId],
    queryFn: () => getWarehouseInventories(warehouseId),
    enabled: Boolean(warehouseId),
  });

  // Đồng bộ số lượng nháp từ server
  useEffect(() => {
    if (inventories) {
      const initialMap: Record<string, number> = {};
      inventories.forEach((inv) => {
        initialMap[inv.id] = inv.quantity;
      });
      setDraftMap(initialMap);
    }
  }, [inventories]);

  // Danh sách các mặt hàng có số lượng bị sửa
  const changedItems = useMemo(() => {
    return inventories
      .filter(
        (inv) =>
          draftMap[inv.id] !== undefined && draftMap[inv.id] !== inv.quantity
      )
      .map((inv) => ({
        id: inv.id,
        quantity: draftMap[inv.id],
      }));
  }, [inventories, draftMap]);

  const isDirty = changedItems.length > 0;

  const handleQuantityChange = (id: string, newQty: number) => {
    setDraftMap((prev) => ({
      ...prev,
      [id]: Math.max(0, newQty),
    }));
  };

  const handleResetDraft = () => {
    const resetMap: Record<string, number> = {};
    inventories.forEach((inv) => {
      resetMap[inv.id] = inv.quantity;
    });
    setDraftMap(resetMap);
  };

  // Batch update mutation
  const updateMutation = useMutation({
    mutationFn: () => updateWarehouseInventories(changedItems),
    onSuccess: (savedList) => {
      queryClient.invalidateQueries({
        queryKey: ["warehouse-inventories", warehouseId],
      });
      toast.success(`Đã lưu thay đổi số lượng cho ${savedList.length} mặt hàng!`);
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Có lỗi xảy ra khi cập nhật tồn kho";
      toast.error(msg);
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteWarehouseInventory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["warehouse-inventories", warehouseId],
      });
      toast.success("Đã xóa vật phẩm khỏi kho!");
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Có lỗi xảy ra khi xóa vật phẩm";
      toast.error(msg);
    },
  });

  const handleDelete = (record: WarehouseInventoryRow) => {
    if (
      window.confirm(
        `Bạn có chắc chắn muốn xóa "${record.itemName}" khỏi kho ${warehouseName}?`
      )
    ) {
      deleteMutation.mutate(record.id);
    }
  };

  const rows: WarehouseInventoryRow[] = inventories.map((inv) => ({
    ...inv,
    key: inv.id,
  }));

  const columns: DataTableColumn<WarehouseInventoryRow>[] = [
    {
      key: "item",
      title: "Vật phẩm cứu trợ",
      render: (record) => (
        <div className="flex items-center gap-3">
          {record.itemImageUrl ? (
            <img
              src={record.itemImageUrl}
              alt={record.itemName}
              className="h-9 w-9 rounded-lg border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500">
              <FaBoxes size={16} />
            </div>
          )}
          <div>
            <span className="font-semibold text-slate-900">{record.itemName}</span>
            <div className="text-xs text-slate-400">
              Đơn vị: {itemUnitLabels[record.itemUnit] || record.itemUnit}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: "quantity",
      title: "Số lượng tồn kho (Chỉnh sửa trực tiếp)",
      render: (record) => {
        const currentDraft = draftMap[record.id] ?? record.quantity;
        const isModified = currentDraft !== record.quantity;

        return (
          <div className="flex items-center gap-2">
            {/* Bộ điều khiển số lượng Inline */}
            <div
              className={`flex items-center rounded-lg border overflow-hidden ${isModified
                  ? "border-cyan-500 ring-1 ring-cyan-500 bg-cyan-50/30"
                  : "border-slate-300 bg-white"
                }`}
            >
              <Button variant="unstyled"
                type="button"
                onClick={() => handleQuantityChange(record.id, currentDraft - 1)}
                disabled={currentDraft <= 0}
                className="px-2 py-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30 text-xs font-bold transition-colors"
                title="Giảm 1"
              >
                <FaMinus size={9} />
              </Button>

              <FormField
                type="number"
                min={0}
                value={currentDraft}
                onChange={(e) =>
                  handleQuantityChange(record.id, parseInt(e.target.value) || 0)
                }
                className={`w-14 text-center text-xs font-bold py-1 focus:outline-none ${isModified ? "text-cyan-800 font-extrabold" : "text-slate-900"
                  }`}
              />

              <Button variant="unstyled"
                type="button"
                onClick={() => handleQuantityChange(record.id, currentDraft + 1)}
                className="px-2 py-1 text-slate-600 hover:bg-slate-100 text-xs font-bold transition-colors"
                title="Tăng 1"
              >
                <FaPlus size={9} />
              </Button>
            </div>

            <span className="text-xs text-slate-500">
              {itemUnitLabels[record.itemUnit]}
            </span>

            <Tag tone={currentDraft > 0 ? "success" : "danger"}>
              {currentDraft > 0 ? "Còn hàng" : "Hết hàng"}
            </Tag>

            {isModified && (
              <Tag tone="warning">Gốc: {record.quantity}</Tag>
            )}
          </div>
        );
      },
    },
    {
      key: "actions",
      title: "Thao tác",
      className: "text-right",
      render: (record) => (
        <TableActions
          align="right"
          showView={false}
          showEdit={false}
          showDelete={true}
          onDelete={() => handleDelete(record)}
        />
      ),
    },
  ];

  return (
    <Section padding="none" className="overflow-hidden">
      {/* Header */}
      <div className="flex flex-col gap-2 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <FaWarehouse className="text-cyan-700" size={16} />
          <h4 className="text-sm font-bold text-slate-900">
            Vật tư tồn kho tại kho cứu trợ
          </h4>
          <Tag tone="info">{inventories.length} mặt hàng</Tag>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={<FaRedo className={isFetching ? "animate-spin" : ""} size={11} />}
            onClick={() => refetch()}
          >
            Làm mới
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<FaPlus size={11} />}
            onClick={() => setAddModalOpen(true)}
          >
            Nhập hàng
          </Button>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex h-28 items-center justify-center text-xs text-slate-400">
          <FaRedo className="mr-2 animate-spin text-cyan-700" />
          Đang tải danh sách vật tư trong kho...
        </div>
      ) : inventories.length === 0 ? (
        <div className="flex h-28 flex-col items-center justify-center text-xs text-slate-400">
          <FaBoxes className="mb-2 text-slate-300" size={24} />
          Kho cứu trợ này hiện chưa có vật phẩm nào được nhập kho.
        </div>
      ) : (
        <div>
          <DataTable<WarehouseInventoryRow>
            columns={columns}
            rows={rows}
          />

          {/* Thanh nổi thông báo và lưu thay đổi khi isDirty */}
          {isDirty && (
            <div className="m-4 flex items-center justify-between rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 shadow-sm animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center gap-2">
                <span className="flex h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                <span className="font-semibold">
                  Bạn có {changedItems.length} mặt hàng đã thay đổi số lượng tồn kho nhưng chưa lưu vào hệ thống!
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  icon={<FaTimes size={10} />}
                  onClick={handleResetDraft}
                  disabled={updateMutation.isPending}
                >
                  Hủy bỏ
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  icon={<FaCheck size={10} />}
                  onClick={() => updateMutation.mutate()}
                  disabled={updateMutation.isPending}
                >
                  {updateMutation.isPending
                    ? "Đang lưu..."
                    : `Lưu thay đổi (${changedItems.length})`}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal Nhập hàng hàng loạt */}
      <AddWarehouseInventoryModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        warehouseId={warehouseId}
        warehouseName={warehouseName}
        existingInventories={inventories}
      />
    </Section>
  );
}
