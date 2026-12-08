import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FaBoxes,
  FaBullhorn,
  FaCheckCircle,
  FaHandHoldingHeart,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaRedo,
  FaSearch,
  FaTimes,
  FaTruck,
  FaUsers,
  FaWarehouse,
} from "react-icons/fa";

import AppImage from "@/components/ui/common/AppImage";
import Tag from "@/components/ui/common/Tag";
import Button from "@/components/ui/common/Button";
import FormField from "@/components/ui/common/FormField";
import Modal from "@/components/ui/common/Modal";
import QuantityInput from "@/components/ui/common/QuantityInput";
import { getStrategicPoints } from "@/services/dispatch";
import { allocateInventory, getWarehouseInventories } from "@/services/inventory";
import { useCoordinatorZones } from "@/hooks/useCoordinatorZones";
import { itemUnitLabels } from "@/types/item";
import type { MapPointDetailRes } from "@/types/mapPoint";
import type { TeamStatus } from "@/types/rescueTeam";

export interface AllocateTargetTeam {
  id: string;
  code?: string;
  teamName: string;
  campaignName?: string;
  leaderName?: string;
  leaderPhone?: string;
  status?: TeamStatus;
  vehicles?: string[];
}

interface AllocateInventoryModalProps {
  open: boolean;
  onClose: () => void;
  team: AllocateTargetTeam | null;
  onSuccess?: () => void;
}

type WarehousePoint = Extract<MapPointDetailRes, { pointType: "WARE_HOUSE" }>;

export default function AllocateInventoryModal({
  open,
  onClose,
  team,
  onSuccess,
}: AllocateInventoryModalProps) {
  const queryClient = useQueryClient();
  const { isCoordinator, myLocationIds, canManageInScope } = useCoordinatorZones();

  const [warehouseId, setWarehouseId] = useState("");
  const [itemSearch, setItemSearch] = useState("");
  // Lưu số lượng cấp phát cho từng mặt hàng: { [itemId]: number | "" }
  const [quantities, setQuantities] = useState<Record<string, number | "">>({});

  const singleCoordinatorLocationId =
    isCoordinator && myLocationIds.length === 1 ? myLocationIds[0] : undefined;

  // Lấy danh sách kho cứu trợ đang hoạt động (lọc theo phạm vi điều phối nếu là COORDINATOR)
  const { data: warehousesPage, isLoading: loadingWarehouses } = useQuery({
    queryKey: ["warehouses-for-allocation", isCoordinator, singleCoordinatorLocationId],
    queryFn: () =>
      getStrategicPoints(
        {
          pointType: "WARE_HOUSE",
          ...(singleCoordinatorLocationId ? { locationId: singleCoordinatorLocationId } : {}),
        },
        0,
        100,
      ),
    enabled: open,
    staleTime: 60 * 1000,
  });

  const warehouses = useMemo<WarehousePoint[]>(() => {
    const content = warehousesPage?.content ?? [];
    return content.filter(
      (point): point is WarehousePoint =>
        point.pointType === "WARE_HOUSE" &&
        point.detail.isActive !== false &&
        canManageInScope(point.locationId)
    );
  }, [warehousesPage, canManageInScope]);

  const selectedWarehouse = useMemo(
    () => warehouses.find((w) => w.id === warehouseId) ?? null,
    [warehouses, warehouseId]
  );

  // Lấy tồn kho của kho đã chọn
  const {
    data: warehouseInventories = [],
    isLoading: loadingInventories,
    isFetching: fetchingInventories,
    refetch: refetchInventories,
  } = useQuery({
    queryKey: ["warehouse-inventories", warehouseId],
    queryFn: () => getWarehouseInventories(warehouseId),
    enabled: open && Boolean(warehouseId),
  });

  // Lọc chỉ lấy các mặt hàng còn hàng trong kho (quantity > 0)
  const availableInventories = useMemo(
    () => warehouseInventories.filter((inv) => inv.quantity > 0),
    [warehouseInventories]
  );

  const filteredInventories = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    if (!q) return availableInventories;
    return availableInventories.filter((inv) =>
      inv.itemName.toLowerCase().includes(q)
    );
  }, [availableInventories, itemSearch]);

  // Reset state khi mở modal hoặc đổi đội
  useEffect(() => {
    if (open) {
      setWarehouseId("");
      setItemSearch("");
      setQuantities({});
    }
  }, [open, team?.id]);

  // Khi đổi kho, reset danh sách số lượng đã nhập của kho cũ
  const handleWarehouseChange = (nextWarehouseId: string) => {
    setWarehouseId(nextWarehouseId);
    setItemSearch("");
    setQuantities({});
  };

  const handleQuantityChange = (itemId: string, value: string) => {
    setQuantities((prev) => ({
      ...prev,
      [itemId]: value === "" ? "" : Math.max(0, Number(value)),
    }));
  };

  const handleSetMax = (itemId: string, maxQty: number) => {
    setQuantities((prev) => ({
      ...prev,
      [itemId]: maxQty,
    }));
  };

  const handleClearItem = (itemId: string) => {
    setQuantities((prev) => ({
      ...prev,
      [itemId]: "",
    }));
  };

  // Danh sách các mặt hàng có số lượng > 0 được chọn cấp phát
  const itemsToAllocate = useMemo(
    () =>
      availableInventories
        .filter((inv) => {
          const q = quantities[inv.itemId];
          return q !== "" && Number(q) > 0;
        })
        .map((inv) => ({
          warehouseInventoryId: inv.id,
          itemId: inv.itemId,
          itemName: inv.itemName,
          itemUnit: inv.itemUnit,
          quantity: Number(quantities[inv.itemId]),
          maxQuantity: inv.quantity,
        })),
    [availableInventories, quantities]
  );

  const hasInvalidQuantity = itemsToAllocate.some(
    (it) => it.quantity > it.maxQuantity
  );

  const mutation = useMutation({
    mutationFn: () => {
      if (!team?.id) throw new Error("Thiếu thông tin đội cứu hộ nhận hàng");
      if (!warehouseId) throw new Error("Vui lòng chọn kho xuất hàng");
      if (itemsToAllocate.length === 0) {
        throw new Error("Vui lòng nhập số lượng cấp phát cho ít nhất một mặt hàng");
      }
      if (hasInvalidQuantity) {
        throw new Error("Có mặt hàng vượt quá số lượng tồn kho khả dụng");
      }

      return allocateInventory({
        warehouseId,
        campaignTeamId: team.id,
        items: itemsToAllocate.map((it) => ({
          warehouseInventoryId: it.warehouseInventoryId,
          itemId: it.itemId,
          quantity: it.quantity,
        })),
      });
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: ["warehouse-inventories", warehouseId],
      });
      if (team?.id) {
        queryClient.invalidateQueries({
          queryKey: ["team-inventories", team.id],
        });
      }
      toast.success(
        `Đã cấp phát thành công ${data.length} mặt hàng cho đội "${team?.teamName || "cứu hộ"}"!`
      );
      onSuccess?.();
      onClose();
    },
    onError: (err: unknown) => {
      const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
      const msg =
        axiosErr?.response?.data?.message ||
        axiosErr?.message ||
        "Có lỗi xảy ra khi cấp phát vật tư";
      toast.error(msg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };

  return (
    <Modal
      open={open && Boolean(team)}
      title="Cấp phát vật tư cho Đội cứu hộ"
      size="xl"
      onClose={() => {
        if (!mutation.isPending) {
          onClose();
        }
      }}
    >
      {team && (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Thông tin đội cứu hộ nhận hàng */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-600 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <FaUsers className="text-cyan-700 shrink-0" />
                <span className="font-semibold uppercase text-cyan-800">
                  Đội cứu hộ tiếp nhận:
                </span>
                <span className="text-sm font-bold text-slate-900">
                  {team.teamName}
                </span>
                {team.code && (
                  <span className="text-[11px] text-slate-500">
                    ({team.code})
                  </span>
                )}
              </div>
              {team.status && (
                <Tag tone={team.status === "READY" ? "success" : "warning"}>
                  {team.status}
                </Tag>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
              {team.campaignName && (
                <span className="inline-flex items-center gap-1 text-sky-700 font-medium">
                  <FaBullhorn size={10} />
                  <span>Chiến dịch: {team.campaignName}</span>
                </span>
              )}
              {team.leaderName && (
                <span>
                  Đội trưởng:{" "}
                  <strong className="font-medium text-slate-700">
                    {team.leaderName}
                  </strong>
                  {team.leaderPhone ? (
                    <span className="ml-1 text-cyan-700">
                      ({team.leaderPhone})
                    </span>
                  ) : null}
                </span>
              )}
              {team.vehicles && team.vehicles.length > 0 && (
                <span className="inline-flex items-center gap-1">
                  <FaTruck size={10} />
                  <span>{team.vehicles.join(", ")}</span>
                </span>
              )}
            </div>
          </div>

          {/* Chọn kho xuất hàng */}
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label
                htmlFor="allocate-warehouse-select"
                className="block text-xs font-semibold text-slate-700"
              >
                Kho cứu trợ xuất hàng <span className="text-rose-500">*</span>
              </label>
              {warehouseId && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="px-2 text-[11px] text-cyan-700 hover:bg-cyan-50"
                  icon={<FaRedo className={fetchingInventories ? "animate-spin" : ""} size={10} />}
                  onClick={() => void refetchInventories()}
                  disabled={fetchingInventories}
                >
                  Làm mới tồn kho
                </Button>
              )}
            </div>

            <FormField as="select"
              id="allocate-warehouse-select"
              value={warehouseId}
              onChange={(e) => handleWarehouseChange(e.target.value)}
              disabled={loadingWarehouses || mutation.isPending}
              required
              className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600 disabled:bg-slate-100"
            >
              <option value="">
                {loadingWarehouses
                  ? "Đang tải danh sách kho cứu trợ..."
                  : "-- Chọn kho cứu trợ xuất vật tư --"}
              </option>
              {warehouses.map((wh) => (
                <option key={wh.id} value={wh.id}>
                  {wh.detail.name || "Kho cứu trợ"}
                  {wh.detail.code ? ` (${wh.detail.code})` : ""}
                </option>
              ))}
            </FormField>

            {warehouses.length === 0 && !loadingWarehouses && (
              <p className="mt-1 text-xs text-amber-600">
                {isCoordinator
                  ? "Hiện chưa có kho cứu trợ nào đang hoạt động thuộc phạm vi quản lý của bạn."
                  : "Hiện chưa có kho cứu trợ nào đang hoạt động."}
              </p>
            )}

            {selectedWarehouse && (
              <div className="mt-2 rounded-md border border-slate-200 bg-white p-2.5 text-xs text-slate-600 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <FaWarehouse className="text-cyan-600 shrink-0" />
                  <span>{selectedWarehouse.detail.name || "Kho cứu trợ"}</span>
                  {selectedWarehouse.detail.code && (
                    <span className="text-[11px] font-normal text-slate-400">
                      ({selectedWarehouse.detail.code})
                    </span>
                  )}
                </div>
                {selectedWarehouse.address && (
                  <p className="flex items-start gap-1.5 text-[11px] text-slate-500">
                    <FaMapMarkerAlt className="mt-0.5 shrink-0 text-rose-500" size={10} />
                    <span>{selectedWarehouse.address}</span>
                  </p>
                )}
                {selectedWarehouse.detail.managerPhone && (
                  <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <FaPhoneAlt className="shrink-0 text-cyan-600" size={10} />
                    <span>Liên hệ kho: {selectedWarehouse.detail.managerPhone}</span>
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Danh sách mặt hàng tồn kho để cấp phát nhiều món cùng lúc */}
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-700">
                Chọn vật tư &amp; số lượng cấp phát{" "}
                {warehouseId ? `(${availableInventories.length} mặt hàng khả dụng)` : ""}{" "}
                <span className="text-rose-500">*</span>
              </label>
              <span className="text-xs font-medium text-cyan-700">
                Đã chọn:{" "}
                <strong className="font-bold text-cyan-900">
                  {itemsToAllocate.length}
                </strong>{" "}
                mặt hàng
              </span>
            </div>

            {!warehouseId ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-xs text-slate-500">
                Vui lòng chọn kho cứu trợ ở trên để xem danh sách vật tư khả dụng.
              </div>
            ) : loadingInventories ? (
              <div className="flex h-32 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-500">
                <FaRedo className="mr-2 animate-spin text-cyan-700" />
                Đang tải tồn kho...
              </div>
            ) : availableInventories.length === 0 ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500">
                Kho này hiện không còn vật tư nào có số lượng tồn kho khả dụng để cấp phát.
              </div>
            ) : (
              <div className="space-y-2">
                {availableInventories.length > 4 && (
                  <FormField
                    type="text"
                    fieldSize="sm"
                    icon={<FaSearch size={12} />}
                    rightSlot={
                      itemSearch ? (
                        <Button
                          variant="unstyled"
                          onClick={() => setItemSearch("")}
                          className="p-1 text-slate-400 hover:text-slate-600"
                          aria-label="Xóa từ khóa tìm vật tư"
                        >
                          <FaTimes size={11} />
                        </Button>
                      ) : undefined
                    }
                    value={itemSearch}
                    onChange={(e) => setItemSearch(e.target.value)}
                    placeholder="Tìm nhanh tên vật tư trong kho..."
                    className="text-xs text-slate-700 focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                  />
                )}

                <div className="max-h-72 overflow-y-auto rounded-lg border border-slate-200 divide-y divide-slate-100">
                  {filteredInventories.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-500">
                      Không tìm thấy vật tư phù hợp với &quot;{itemSearch}&quot;.
                    </div>
                  ) : (
                    filteredInventories.map((inv) => {
                      const currentVal = quantities[inv.itemId] ?? "";
                      const isSelected = currentVal !== "" && Number(currentVal) > 0;
                      const isOver = Number(currentVal) > inv.quantity;

                      return (
                        <div
                          key={inv.id}
                          className={`flex flex-col sm:flex-row sm:items-center justify-between p-3 gap-2 transition-colors ${
                            isSelected ? "bg-cyan-50/40" : "hover:bg-slate-50"
                          }`}
                        >
                          {/* Item info */}
                          <div className="flex items-center gap-3 min-w-0">
                            <AppImage
                              src={inv.itemImageUrl}
                              alt={inv.itemName}
                              variant="rounded"
                              size="md"
                              fallback={<FaBoxes size={16} />}
                              fallbackClassName="bg-white text-cyan-600"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-slate-800">
                                {inv.itemName}
                              </p>
                              <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                                <span>
                                  Đơn vị: {itemUnitLabels[inv.itemUnit] || inv.itemUnit}
                                </span>
                                <span className="font-semibold text-cyan-800">
                                  Tồn kho: {inv.quantity}{" "}
                                  {itemUnitLabels[inv.itemUnit] || inv.itemUnit}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Quantity controls */}
                          <div className="flex items-center gap-2 sm:self-center">
                            <QuantityInput
                              size="sm"
                              min={0}
                              max={inv.quantity}
                              value={currentVal === "" ? 0 : Number(currentVal)}
                              highlight={isSelected}
                              error={isOver}
                              disabled={mutation.isPending}
                              ariaLabel={`Số lượng cấp phát ${inv.itemName}`}
                              onChange={(nextVal) =>
                                handleQuantityChange(
                                  inv.itemId,
                                  nextVal === 0 ? "" : String(nextVal)
                                )
                              }
                            />

                            <Button
                              variant="unstyled"
                              type="button"
                              onClick={() => handleSetMax(inv.itemId, inv.quantity)}
                              className="rounded border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-cyan-700 hover:bg-cyan-50 hover:border-cyan-300"
                              title="Cấp toàn bộ số lượng tồn kho"
                            >
                              Tối đa
                            </Button>

                            {isSelected && (
                              <Button
                                variant="unstyled"
                                type="button"
                                onClick={() => handleClearItem(inv.itemId)}
                                className="rounded p-1 text-slate-400 hover:text-rose-500"
                                title="Bỏ chọn mặt hàng này"
                                aria-label="Bỏ chọn mặt hàng này"
                              >
                                <FaTimes size={11} />
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {hasInvalidQuantity && (
              <p className="mt-1 text-xs text-rose-600 font-medium">
                Có mặt hàng nhập số lượng cấp phát vượt quá tồn kho khả dụng. Vui lòng kiểm tra lại.
              </p>
            )}
          </div>

          {/* Tóm tắt gói vật tư được cấp phát */}
          {itemsToAllocate.length > 0 && (
            <div className="rounded-lg border border-cyan-200 bg-cyan-50/60 p-3 text-xs">
              <span className="font-bold text-cyan-900 flex items-center gap-1.5 mb-1.5">
                <FaCheckCircle className="text-cyan-600" />
                <span>Gói vật tư cấp phát ({itemsToAllocate.length} mặt hàng):</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {itemsToAllocate.map((it) => (
                  <span
                    key={it.itemId}
                    className="inline-flex items-center gap-1 rounded bg-white px-2 py-1 text-xs font-medium text-slate-800 border border-cyan-200 shadow-2xs"
                  >
                    <span>{it.itemName}:</span>
                    <strong className="text-cyan-800">
                      {it.quantity} {itemUnitLabels[it.itemUnit] || it.itemUnit}
                    </strong>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <Button
              variant="outline"
              size="sm"
              type="button"
              onClick={onClose}
              disabled={mutation.isPending}
            >
              Hủy
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              icon={<FaHandHoldingHeart size={12} />}
              disabled={
                mutation.isPending ||
                !warehouseId ||
                itemsToAllocate.length === 0 ||
                hasInvalidQuantity
              }
            >
              {mutation.isPending
                ? "Đang cấp phát..."
                : `Xác nhận cấp phát (${itemsToAllocate.length} mặt hàng)`}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
