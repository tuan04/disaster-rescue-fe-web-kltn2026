import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FaBoxes,
  FaBullhorn,
  FaCheckCircle,
  FaHandHoldingHeart,
  FaTimes,
  FaTruck,
  FaUsers,
  FaWarehouse,
} from "react-icons/fa";

import { AdminButton, StatusTag } from "@/components/ui/admin/AdminUi";
import Modal from "@/components/ui/common/Modal";
import { getActiveCampaigns, getTeams } from "@/services/campaignTeam";
import { allocateInventory } from "@/services/inventory";
import { itemUnitLabels } from "@/types/item";
import type { WarehouseInventoryResponse } from "@/types/inventory";
import type { PageResponse } from "@/types/response";
import type { TeamSummaryResponse } from "@/types/rescueTeam";

interface AllocateInventoryModalProps {
  open: boolean;
  onClose: () => void;
  warehouseId: string;
  warehouseName: string;
  inventories: WarehouseInventoryResponse[];
  initialSelectedItem?: WarehouseInventoryResponse | null;
  onSuccess?: () => void;
}

export default function AllocateInventoryModal({
  open,
  onClose,
  warehouseId,
  warehouseName,
  inventories = [],
  initialSelectedItem = null,
  onSuccess,
}: AllocateInventoryModalProps) {
  const queryClient = useQueryClient();

  const [filterCampaignId, setFilterCampaignId] = useState<string>("");
  const [campaignTeamId, setCampaignTeamId] = useState("");
  // Lưu số lượng cấp phát cho từng mặt hàng: { [itemId]: number | "" }
  const [quantities, setQuantities] = useState<Record<string, number | "">>({});

  // Lọc chỉ lấy các mặt hàng còn hàng trong kho (quantity > 0)
  const availableInventories = inventories.filter((inv) => inv.quantity > 0);

  // Lấy danh sách các chiến dịch đang hoạt động để lọc đội
  const { data: campaigns = [] } = useQuery({
    queryKey: ["active-campaigns-for-allocation"],
    queryFn: getActiveCampaigns,
    enabled: open,
    staleTime: 60 * 1000,
  });

  // Lấy danh sách các đội cứu hộ đã được phê duyệt
  const { data: teamsData, isLoading: loadingTeams } = useQuery<PageResponse<TeamSummaryResponse>>({
    queryKey: ["teams-for-allocation", filterCampaignId],
    queryFn: () =>
      getTeams({
        campaignId: filterCampaignId || undefined,
        approvalStatus: "APPROVED",
        size: 100,
      }),
    enabled: open,
    staleTime: 30 * 1000,
  });

  const teams: TeamSummaryResponse[] = (teamsData?.content ?? []).filter(
    (t: TeamSummaryResponse) => t.status !== "DISBANDED"
  );
  const selectedTeam = teams.find((t: TeamSummaryResponse) => t.id === campaignTeamId);

  // Khởi tạo state khi mở modal
  useEffect(() => {
    if (open) {
      setFilterCampaignId("");
      setCampaignTeamId("");
      const initialMap: Record<string, number | ""> = {};
      if (initialSelectedItem && initialSelectedItem.quantity > 0) {
        initialMap[initialSelectedItem.itemId] = 1;
      }
      setQuantities(initialMap);
    }
  }, [open, initialSelectedItem]);

  // Cập nhật số lượng cho 1 mặt hàng
  const handleQuantityChange = (itemId: string, value: string) => {
    setQuantities((prev) => ({
      ...prev,
      [itemId]: value === "" ? "" : Math.max(0, Number(value)),
    }));
  };

  // Cấp tối đa cho 1 mặt hàng
  const handleSetMax = (itemId: string, maxQty: number) => {
    setQuantities((prev) => ({
      ...prev,
      [itemId]: maxQty,
    }));
  };

  // Xóa / Bỏ chọn 1 mặt hàng
  const handleClearItem = (itemId: string) => {
    setQuantities((prev) => ({
      ...prev,
      [itemId]: "",
    }));
  };

  // Danh sách các mặt hàng có số lượng > 0 được chọn cấp phát
  const itemsToAllocate = availableInventories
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
    }));

  // Kiểm tra có mặt hàng nào vượt quá tồn kho không
  const hasInvalidQuantity = itemsToAllocate.some(
    (it) => it.quantity > it.maxQuantity
  );

  const mutation = useMutation({
    mutationFn: () => {
      if (!warehouseId) throw new Error("Thiếu thông tin kho xuất");
      if (!campaignTeamId) throw new Error("Vui lòng chọn đội cứu hộ nhận hàng");
      if (itemsToAllocate.length === 0) {
        throw new Error("Vui lòng nhập số lượng cấp phát cho ít nhất một mặt hàng");
      }
      if (hasInvalidQuantity) {
        throw new Error("Có mặt hàng vượt quá số lượng tồn kho khả dụng");
      }

      return allocateInventory({
        warehouseId,
        campaignTeamId,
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
      queryClient.invalidateQueries({
        queryKey: ["team-inventories", campaignTeamId],
      });
      toast.success(
        `Đã cấp phát thành công ${data.length} mặt hàng cho đội "${selectedTeam?.teamName || "cứu hộ"}"!`
      );
      onSuccess?.();
      onClose();
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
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
      open={open}
      title="Cấp phát vật tư cho Đội cứu hộ"
      size="xl"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Kho xuất & Lọc chiến dịch */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase text-cyan-800">
              <FaWarehouse className="text-cyan-600" />
              <span>Kho xuất hàng:</span>
            </span>
            <p className="mt-1 text-sm font-bold text-slate-800 truncate" title={warehouseName}>
              {warehouseName}
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Chiến dịch cứu trợ (bộ lọc đội)
            </label>
            <select
              value={filterCampaignId}
              onChange={(e) => {
                setFilterCampaignId(e.target.value);
                setCampaignTeamId("");
              }}
              className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
            >
              <option value="">-- Tất cả chiến dịch đang diễn ra --</option>
              {campaigns.map((camp) => (
                <option key={camp.id} value={camp.id}>
                  {camp.code ? `${camp.code} — ${camp.name}` : camp.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Chọn Đội cứu hộ nhận hàng */}
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Đội cứu hộ tiếp nhận <span className="text-rose-500">*</span>
          </label>
          <select
            value={campaignTeamId}
            onChange={(e) => setCampaignTeamId(e.target.value)}
            disabled={loadingTeams}
            required
            className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600 disabled:bg-slate-100"
          >
            <option value="">-- Chọn đội cứu hộ tiếp nhận gói vật tư --</option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.teamName} {team.leaderName ? `(Đội trưởng: ${team.leaderName})` : ""}
              </option>
            ))}
          </select>

          {teams.length === 0 && !loadingTeams && (
            <p className="mt-1 text-xs text-amber-600">
              {filterCampaignId
                ? "Không có đội cứu hộ nào khả dụng trong chiến dịch này."
                : "Hiện chưa có đội cứu hộ nào khả dụng."}
            </p>
          )}

          {/* Chi tiết đội được chọn */}
          {selectedTeam && (
            <div className="mt-2 rounded-md border border-slate-200 bg-white p-2.5 text-xs text-slate-600 space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <FaUsers className="text-cyan-600" />
                  <span>{selectedTeam.teamName}</span>
                </div>
                {selectedTeam.status && (
                  <StatusTag tone={selectedTeam.status === "READY" ? "success" : "warning"}>
                    {selectedTeam.status}
                  </StatusTag>
                )}
              </div>
              {selectedTeam.campaignName && (
                <div className="flex items-center gap-1 text-[11px] text-sky-700">
                  <FaBullhorn size={10} />
                  <span>Chiến dịch: {selectedTeam.campaignName}</span>
                </div>
              )}
              {selectedTeam.leaderName && (
                <p>
                  Đội trưởng:{" "}
                  <span className="font-medium text-slate-700">
                    {selectedTeam.leaderName}
                  </span>{" "}
                  {selectedTeam.leaderPhone && (
                    <span className="font-mono text-cyan-700">
                      ({selectedTeam.leaderPhone})
                    </span>
                  )}
                </p>
              )}
              {selectedTeam.vehicles && selectedTeam.vehicles.length > 0 && (
                <div className="flex items-center gap-1 text-[11px] text-slate-500">
                  <FaTruck size={10} />
                  <span>Phương tiện: {selectedTeam.vehicles.join(", ")}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Danh sách các mặt hàng tồn kho để chọn cấp phát */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Danh sách vật tư trong kho ({availableInventories.length} mặt hàng khả dụng) <span className="text-rose-500">*</span>
            </label>
            <span className="text-xs font-medium text-cyan-700">
              Đã chọn: <strong className="font-bold text-cyan-900">{itemsToAllocate.length}</strong> mặt hàng
            </span>
          </div>

          {availableInventories.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500">
              Kho này hiện không còn vật tư nào có số lượng tồn kho khả dụng để cấp phát.
            </div>
          ) : (
            <div className="max-h-72 overflow-y-auto rounded-lg border border-slate-200 divide-y divide-slate-100">
              {availableInventories.map((inv) => {
                const currentVal = quantities[inv.itemId] ?? "";
                const isSelected = currentVal !== "" && Number(currentVal) > 0;
                const isOver = Number(currentVal) > inv.quantity;

                return (
                  <div
                    key={inv.id}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between p-3 gap-2 transition-colors ${
                      isSelected
                        ? "bg-cyan-50/40"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    {/* Item info */}
                    <div className="flex items-center gap-3 min-w-0">
                      {inv.itemImageUrl ? (
                        <img
                          src={inv.itemImageUrl}
                          alt={inv.itemName}
                          className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-cyan-600">
                          <FaBoxes size={16} />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-800">
                          {inv.itemName}
                        </p>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                          <span>Đơn vị: {itemUnitLabels[inv.itemUnit] || inv.itemUnit}</span>
                          <span className="font-semibold text-cyan-800">
                            Tồn kho: {inv.quantity} {itemUnitLabels[inv.itemUnit] || inv.itemUnit}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Quantity controls */}
                    <div className="flex items-center gap-2 sm:self-center">
                      <div className="relative w-28">
                        <input
                          type="number"
                          min={0}
                          max={inv.quantity}
                          step={1}
                          placeholder="Số lượng"
                          value={currentVal}
                          onChange={(e) =>
                            handleQuantityChange(inv.itemId, e.target.value)
                          }
                          className={`h-9 w-full rounded-md border px-2.5 text-xs outline-none transition-colors ${
                            isOver
                              ? "border-rose-500 bg-rose-50 text-rose-700 focus:ring-1 focus:ring-rose-500"
                              : isSelected
                              ? "border-cyan-600 bg-white text-slate-900 font-semibold"
                              : "border-slate-300 bg-white text-slate-700"
                          }`}
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSetMax(inv.itemId, inv.quantity)}
                        className="rounded border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-cyan-700 hover:bg-cyan-50 hover:border-cyan-300"
                        title="Cấp toàn bộ số lượng tồn kho"
                      >
                        Tối đa
                      </button>

                      {isSelected && (
                        <button
                          type="button"
                          onClick={() => handleClearItem(inv.itemId)}
                          className="rounded p-1 text-slate-400 hover:text-rose-500"
                          title="Bỏ chọn mặt hàng này"
                        >
                          <FaTimes size={11} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {hasInvalidQuantity && (
            <p className="mt-1 text-xs text-rose-600 font-medium">
              ⚠️ Có mặt hàng nhập số lượng cấp phát vượt quá tồn kho khả dụng! Vui lòng kiểm tra lại.
            </p>
          )}
        </div>

        {/* Danh sách tóm tắt các món được cấp phát */}
        {itemsToAllocate.length > 0 && (
          <div className="rounded-lg border border-cyan-200 bg-cyan-50/60 p-3 text-xs">
            <span className="font-bold text-cyan-900 flex items-center gap-1.5 mb-1.5">
              <FaCheckCircle className="text-cyan-600" />
              <span>Gói vật tư xuất kho ({itemsToAllocate.length} món):</span>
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
          <AdminButton variant="outline" size="sm" type="button" onClick={onClose}>
            Hủy
          </AdminButton>
          <AdminButton
            variant="primary"
            size="sm"
            type="submit"
            icon={<FaHandHoldingHeart size={12} />}
            disabled={
              mutation.isPending ||
              !campaignTeamId ||
              itemsToAllocate.length === 0 ||
              hasInvalidQuantity
            }
          >
            {mutation.isPending
              ? "Đang cấp phát..."
              : `Xác nhận cấp phát (${itemsToAllocate.length} mặt hàng)`}
          </AdminButton>
        </div>
      </form>
    </Modal>
  );
}
