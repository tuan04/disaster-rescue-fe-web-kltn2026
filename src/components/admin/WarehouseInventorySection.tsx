import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FaBoxes,
  FaCheck,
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
import AppImage from "@/components/ui/common/AppImage";
import Button from "@/components/ui/common/Button";
import QuantityInput from "@/components/ui/common/QuantityInput";
import Tag from "@/components/ui/common/Tag";

type WarehouseInventoryRow = WarehouseInventoryResponse & { key: string };

interface WarehouseInventorySectionProps {
  warehouseId: string;
  warehouseName: string;
  readOnly?: boolean;
}

export default function WarehouseInventorySection({
  warehouseId,
  warehouseName,
  readOnly = false,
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
          <AppImage
            src={record.itemImageUrl}
            alt={record.itemName}
            variant="rounded"
            size="custom"
            className="h-9 w-9"
            fallback={<FaBoxes size={16} />}
            fallbackClassName="bg-slate-50 text-slate-500"
          />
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
      title: readOnly ? "Số lượng tồn kho" : "Số lượng tồn kho (Chỉnh sửa trực tiếp)",
      render: (record) => {
        if (readOnly) {
          return (
            <span className="font-semibold text-slate-800">
              {record.quantity}{" "}
              <span className="text-xs font-normal text-slate-500">
                {itemUnitLabels[record.itemUnit] || record.itemUnit}
              </span>
            </span>
          );
        }

        const currentDraft = draftMap[record.id] ?? record.quantity;
        const isModified = currentDraft !== record.quantity;

        return (
          <div className="flex items-center gap-2">
            <QuantityInput
              size="sm"
              min={0}
              value={currentDraft}
              highlight={isModified}
              ariaLabel={`Số lượng ${record.itemName}`}
              onChange={(nextVal) => handleQuantityChange(record.id, nextVal)}
            />

            <span className="text-xs text-slate-500">
              {itemUnitLabels[record.itemUnit]}
            </span>

            {isModified && (
              <Tag tone="warning">Gốc: {record.quantity}</Tag>
            )}
          </div>
        );
      },
    },
    ...(readOnly
      ? []
      : [
          {
            key: "actions",
            title: "Thao tác",
            className: "text-right",
            render: (record: WarehouseInventoryRow) => (
              <TableActions
                align="right"
                showView={false}
                showEdit={false}
                showDelete={true}
                onDelete={() => handleDelete(record)}
              />
            ),
          },
        ]),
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
          {!readOnly && (
            <Button
              variant="primary"
              size="sm"
              icon={<FaPlus size={11} />}
              onClick={() => setAddModalOpen(true)}
            >
              Nhập hàng
            </Button>
          )}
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
          {!readOnly && isDirty && (
              <div className="flex justify-end gap-2 p-3">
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
          )}
        </div>
      )}

      {/* Modal Nhập hàng hàng loạt */}
      {!readOnly && (
        <AddWarehouseInventoryModal
          open={addModalOpen}
          onClose={() => setAddModalOpen(false)}
          warehouseId={warehouseId}
          warehouseName={warehouseName}
          existingInventories={inventories}
        />
      )}
    </Section>
  );
}
