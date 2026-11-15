import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FaBoxes,
  FaCheckSquare,
  FaPlus,
  FaRegSquare,
  FaTrash,
  FaWarehouse,
} from "react-icons/fa";

import { AdminButton } from "@/components/ui/admin/AdminUi";
import Modal from "@/components/ui/common/Modal";
import { getItems } from "@/services/item";
import { createWarehouseInventories } from "@/services/inventory";
import { itemUnitLabels, type ItemResponse } from "@/types/item";
import type { WarehouseInventoryResponse } from "@/types/inventory";

interface AddWarehouseInventoryModalProps {
  open: boolean;
  onClose: () => void;
  warehouseId: string;
  warehouseName: string;
  existingInventories?: WarehouseInventoryResponse[];
  onSuccess?: () => void;
}

interface SelectedItemEntry {
  item: ItemResponse;
  quantity: number;
}

export default function AddWarehouseInventoryModal({
  open,
  onClose,
  warehouseId,
  warehouseName,
  existingInventories = [],
  onSuccess,
}: AddWarehouseInventoryModalProps) {
  const queryClient = useQueryClient();

  const [keyword, setKeyword] = useState("");
  // Map itemId -> SelectedItemEntry
  const [selectedMap, setSelectedMap] = useState<Record<string, SelectedItemEntry>>({});

  // Lấy danh mục vật tư
  const { data: itemsData, isLoading: loadingItems } = useQuery({
    queryKey: ["items-select-list", keyword],
    queryFn: () => getItems({ keyword: keyword.trim() || undefined, size: 100 }),
    enabled: open,
    staleTime: 60 * 1000,
  });

  const items = itemsData?.content ?? [];
  const selectedEntries = Object.values(selectedMap);

  useEffect(() => {
    if (open) {
      setSelectedMap({});
      setKeyword("");
    }
  }, [open]);

  const toggleSelect = (item: ItemResponse) => {
    setSelectedMap((prev) => {
      const next = { ...prev };
      if (next[item.id]) {
        delete next[item.id];
      } else {
        next[item.id] = { item, quantity: 1 };
      }
      return next;
    });
  };

  const handleQuantityChange = (itemId: string, qty: number) => {
    setSelectedMap((prev) => {
      if (!prev[itemId]) return prev;
      return {
        ...prev,
        [itemId]: { ...prev[itemId], quantity: Math.max(1, qty) },
      };
    });
  };

  const mutation = useMutation({
    mutationFn: () => {
      if (selectedEntries.length === 0) {
        throw new Error("Vui lòng chọn ít nhất một vật phẩm từ danh mục");
      }

      for (const entry of selectedEntries) {
        if (!entry.quantity || entry.quantity <= 0) {
          throw new Error(`Số lượng của "${entry.item.name}" phải lớn hơn 0`);
        }
      }

      return createWarehouseInventories({
        warehouseId,
        items: selectedEntries.map((e) => ({
          itemId: e.item.id,
          quantity: e.quantity,
        })),
      });
    },
    onSuccess: (savedList) => {
      queryClient.invalidateQueries({
        queryKey: ["warehouse-inventories", warehouseId],
      });

      toast.success(
        `Đã nhập thành công ${savedList.length} mặt hàng vào kho "${warehouseName}"!`
      );

      onSuccess?.();
      onClose();
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Có lỗi xảy ra khi nhập kho";
      toast.error(msg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nhập vật phẩm cứu trợ vào kho"
      size="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Banner kho */}
        <div className="flex items-center gap-2.5 rounded-lg border border-cyan-100 bg-cyan-50 p-3 text-xs text-cyan-900">
          <FaWarehouse className="text-cyan-700 shrink-0" size={16} />
          <div>
            <div className="font-semibold text-cyan-950">
              Kho tiếp nhận: {warehouseName}
            </div>
            <div className="text-cyan-700">
              Chọn một hoặc nhiều vật phẩm từ danh mục hệ thống và nhập số lượng lô hàng. Hệ thống tự động cộng dồn số lượng nếu mặt hàng đã có sẵn trong kho.
            </div>
          </div>
        </div>

        {/* Ô tìm kiếm mặt hàng */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            1. Tìm kiếm và chọn mặt hàng cứu trợ:
          </label>
          <input
            type="text"
            placeholder="Tìm theo tên vật phẩm (Áo phao, Nước đóng chai, Mì gói...)"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
          />
        </div>

        {/* Danh sách vật phẩm có thể chọn */}
        <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-2 space-y-1">
          {loadingItems ? (
            <div className="py-6 text-center text-xs text-slate-400">
              Đang tải danh mục vật tư...
            </div>
          ) : items.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400">
              Không tìm thấy vật phẩm nào khớp với từ khóa "{keyword}".
            </div>
          ) : (
            items.map((item) => {
              const isSelected = Boolean(selectedMap[item.id]);
              const existing = existingInventories.find((inv) => inv.itemId === item.id);
              const unitName = itemUnitLabels[item.unit] || item.unit;

              return (
                <div
                  key={item.id}
                  onClick={() => toggleSelect(item)}
                  className={`flex items-center justify-between p-2 rounded-lg border cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-cyan-50 border-cyan-300"
                      : "bg-white border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {isSelected ? (
                      <FaCheckSquare className="text-cyan-700 shrink-0" size={16} />
                    ) : (
                      <FaRegSquare className="text-slate-400 shrink-0" size={16} />
                    )}

                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-8 w-8 rounded object-cover border border-slate-200"
                      />
                    ) : (
                      <div className="flex h-8 w-8 items-center justify-center rounded border border-slate-200 bg-slate-100 text-slate-400">
                        <FaBoxes size={14} />
                      </div>
                    )}

                    <div>
                      <div className="text-xs font-bold text-slate-800">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        ĐVT: {unitName} {existing ? `(Kho hiện có: ${existing.quantity})` : ""}
                      </div>
                    </div>
                  </div>

                  {existing && (
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 border border-slate-200">
                      Đã có trong kho
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Danh sách các món đã chọn kèm ô nhập số lượng */}
        {selectedEntries.length > 0 && (
          <div className="space-y-2 border-t border-slate-100 pt-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800">
                2. Số lượng nhập kho ({selectedEntries.length} mặt hàng đã chọn):
              </label>
              <button
                type="button"
                onClick={() => setSelectedMap({})}
                className="text-[11px] text-red-600 hover:underline"
              >
                Bỏ chọn tất cả
              </button>
            </div>

            <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
              {selectedEntries.map(({ item, quantity }) => {
                const unitName = itemUnitLabels[item.unit] || item.unit;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-2 rounded-lg border border-slate-200 bg-white"
                  >
                    <div className="flex-1 mr-3">
                      <div className="text-xs font-semibold text-slate-800 truncate">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Đơn vị tính: {unitName}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden">
                        <button
                          type="button"
                          onClick={() => handleQuantityChange(item.id, quantity - 1)}
                          disabled={quantity <= 1}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold disabled:opacity-40"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          min={1}
                          value={quantity}
                          onChange={(e) =>
                            handleQuantityChange(item.id, parseInt(e.target.value) || 1)
                          }
                          className="w-16 text-center text-xs font-bold text-slate-900 py-1 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleQuantityChange(item.id, quantity + 1)}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleSelect(item)}
                        className="p-1 text-slate-400 hover:text-red-500"
                        title="Xóa món này"
                      >
                        <FaTrash size={12} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <AdminButton variant="outline" size="sm" type="button" onClick={onClose}>
            Hủy bỏ
          </AdminButton>
          <AdminButton
            variant="primary"
            size="sm"
            type="submit"
            icon={<FaPlus size={11} />}
            disabled={selectedEntries.length === 0 || mutation.isPending}
          >
            {mutation.isPending
              ? "Đang lưu..."
              : selectedEntries.length > 0
              ? `Nhập kho (${selectedEntries.length} mặt hàng)`
              : "Nhập hàng vào kho"}
          </AdminButton>
        </div>
      </form>
    </Modal>
  );
}
