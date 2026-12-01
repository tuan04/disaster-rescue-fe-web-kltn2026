import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  FaBoxes,
  FaCheckCircle,
  FaEdit,
  FaExclamationTriangle,
  FaHandHoldingHeart,
  FaTimesCircle,
  FaTruck,
} from "react-icons/fa";

import AppImage from "@/components/ui/common/AppImage";
import Tag from "@/components/ui/common/Tag";
import Modal from "@/components/ui/common/Modal";
import DetailList, { DetailItem } from "@/components/ui/common/DetailList";
import AllocateInventoryModal from "@/components/admin/AllocateInventoryModal";
import RejectTeamModal from "@/components/admin/RejectTeamModal";
import { formatDateTime } from "@/helpers/dateHelper";
import { approveTeam, disbandTeam, getTeamById } from "@/services/campaignTeam";
import { getTeamInventories } from "@/services/inventory";
import { itemUnitLabels } from "@/types/item";
import {
  COMMON_RESCUE_VEHICLES,
  teamApprovalStatusMeta,
  teamStatusMeta,
  type TeamResponse,
} from "@/types/rescueTeam";
import Button from "@/components/ui/common/Button";

interface RescueTeamDetailModalProps {
  open: boolean;
  onClose: () => void;
  teamId: string | null;
  onEdit?: (team: TeamResponse) => void;
}

export default function RescueTeamDetailModal({
  open,
  onClose,
  teamId,
  onEdit,
}: RescueTeamDetailModalProps) {
  const queryClient = useQueryClient();
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [allocateModalOpen, setAllocateModalOpen] = useState(false);

  // Fetch full team detail
  const {
    data: team,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["rescue-team-detail", teamId],
    queryFn: () => {
      if (!teamId) throw new Error("Missing teamId");
      return getTeamById(teamId);
    },
    enabled: Boolean(open && teamId),
  });

  // Fetch team mobile inventories
  const { data: teamInventories = [], isLoading: loadingInventories } = useQuery({
    queryKey: ["team-inventories", teamId],
    queryFn: () => {
      if (!teamId) return [];
      return getTeamInventories(teamId);
    },
    enabled: Boolean(open && teamId),
  });

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: () => {
      if (!teamId) throw new Error("Missing teamId");
      return approveTeam(teamId);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["rescue-teams"] });
      queryClient.invalidateQueries({ queryKey: ["rescue-team-detail", teamId] });
      toast.success(`Đã phê duyệt đội cứu hộ "${res.teamName}"!`);
      refetch();
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Có lỗi xảy ra khi phê duyệt đội";
      toast.error(msg);
    },
  });

  // Disband mutation
  const disbandMutation = useMutation({
    mutationFn: () => {
      if (!teamId) throw new Error("Missing teamId");
      return disbandTeam(teamId);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["rescue-teams"] });
      queryClient.invalidateQueries({ queryKey: ["rescue-team-detail", teamId] });
      toast.success(`Đã giải tán đội cứu hộ "${res.teamName}"!`);
      refetch();
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Có lỗi xảy ra khi giải tán đội";
      toast.error(msg);
    },
  });

  const getVehicleLabel = (val: string) => {
    const found = COMMON_RESCUE_VEHICLES.find((v) => v.value === val);
    return found ? found.label : val;
  };

  const handleDisbandConfirm = () => {
    if (
      window.confirm(
        `Bạn có chắc chắn muốn giải tán đội cứu hộ "${team?.teamName}"? Hành động này sẽ chuyển trạng thái đội sang Đã giải tán.`
      )
    ) {
      disbandMutation.mutate();
    }
  };

  return (
    <>
      <Modal
        open={open}
        title={team ? `Chi tiết: ${team.teamName}` : "Chi tiết đội cứu hộ"}
        size="2xl"
        onClose={onClose}
      >
        {isLoading ? (
          <div className="flex h-40 items-center justify-center text-sm text-slate-500">
            Đang tải thông tin đội cứu hộ...
          </div>
        ) : team ? (
          <div className="space-y-5">
            {/* Quick Badges */}
            <div className="flex flex-wrap items-center gap-2">
              <Tag
                tone={teamApprovalStatusMeta[team.approvalStatus]?.tone || "default"}
              >
                Phê duyệt: {teamApprovalStatusMeta[team.approvalStatus]?.label || team.approvalStatus}
              </Tag>

              <Tag tone={teamStatusMeta[team.status]?.tone || "default"}>
                Hoạt động: {teamStatusMeta[team.status]?.label || team.status}
              </Tag>

              {team.campaignName && (
                <Tag tone="info">
                  Chiến dịch: {team.campaignName}
                </Tag>
              )}
            </div>

            {/* Information Grid */}
            <DetailList columns={2} divided>
              <DetailItem label="Mã đội cứu hộ" emptyText="Chưa có mã">
                {team.code ? (
                  <span className="select-all">{team.code}</span>
                ) : null}
              </DetailItem>

              <DetailItem label="Tên đội cứu hộ" value={team.teamName} />

              <DetailItem
                label="Đội trưởng phụ trách"
                emptyText="Chưa có thông tin"
              >
                {team.leaderName || team.leaderId ? (
                  <div>
                    <div>{team.leaderName || "Chưa có thông tin"}</div>
                    {team.leaderId && (
                      <div className="mt-0.5 text-xs text-slate-400 select-all">
                        UID: {team.leaderId}
                      </div>
                    )}
                  </div>
                ) : null}
              </DetailItem>

              <DetailItem
                label="Số điện thoại liên lạc"
                emptyText="Chưa cập nhật"
              >
                {team.leaderPhone ? (
                  <a
                    href={`tel:${team.leaderPhone}`}
                    className="text-cyan-700 hover:underline"
                  >
                    {team.leaderPhone}
                  </a>
                ) : null}
              </DetailItem>

              <DetailItem
                label="Thời gian gửi yêu cầu"
                value={
                  team.requestedAt ? formatDateTime(team.requestedAt) : undefined
                }
              />

              <DetailItem
                label="Thời gian tạo"
                value={
                  team.createdAt ? formatDateTime(team.createdAt) : undefined
                }
              />

              {team.reviewedAt && (
                <DetailItem
                  label="Thời gian phê duyệt"
                  value={formatDateTime(team.reviewedAt)}
                />
              )}

              {team.rejectionReason && (
                <DetailItem label="Lý do từ chối yêu cầu" span={2}>
                  <span className="text-danger">{team.rejectionReason}</span>
                </DetailItem>
              )}

              <DetailItem
                label={`Phương tiện cứu nạn được trang bị (${team.vehicles?.length || 0})`}
                span={2}
                emptyText="Chưa đăng ký phương tiện cứu hộ nào."
              >
                {team.vehicles && team.vehicles.length > 0 ? (
                  <div className="mt-0.5 flex flex-wrap gap-2">
                    {team.vehicles.map((v) => (
                      <Tag
                        key={v}
                        tone="default"
                        size="md"
                        icon={<FaTruck size={11} />}
                      >
                        {getVehicleLabel(v)}
                      </Tag>
                    ))}
                  </div>
                ) : null}
              </DetailItem>
            </DetailList>

            {/* Team Mobile Inventory section */}
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 mb-3">
                <div className="flex items-center gap-2">
                  <FaBoxes className="text-cyan-700" size={14} />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Vật tư cứu trợ trang bị ({teamInventories.length} mặt hàng)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-400">Kho lưu động của đội</span>
                  {team.approvalStatus === "APPROVED" && team.status !== "DISBANDED" && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-cyan-800 border-cyan-300 hover:bg-cyan-50"
                      icon={<FaHandHoldingHeart size={12} className="text-cyan-700" />}
                      onClick={() => setAllocateModalOpen(true)}
                    >
                      Cấp phát vật tư
                    </Button>
                  )}
                </div>
              </div>

              {loadingInventories ? (
                <div className="py-4 text-center text-xs text-slate-400">
                  Đang tải danh sách vật tư của đội...
                </div>
              ) : teamInventories.length === 0 ? (
                <p className="py-3 text-center text-xs text-slate-400 italic">
                  Đội hiện chưa được cấp phát vật tư cứu trợ nào.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {teamInventories.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex items-center gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-2.5"
                    >
                      <AppImage
                        src={inv.itemImageUrl}
                        alt={inv.itemName}
                        variant="thumbnail"
                        size="md"
                        fallback={<FaBoxes size={18} />}
                        fallbackClassName="bg-white text-cyan-600"
                      />
                      <div className="min-w-0 flex-1 text-xs">
                        <p className="truncate font-semibold text-slate-800">
                          {inv.itemName}
                        </p>
                        <p className="mt-0.5 text-slate-500">
                          Số lượng:{" "}
                          <span className="font-bold text-cyan-700">
                            {inv.currentQuantity}
                          </span>{" "}
                          <span>{itemUnitLabels[inv.itemUnit] || inv.itemUnit}</span>
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
              <div className="flex items-center gap-2">
                {team.approvalStatus === "PENDING" && (
                  <>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      icon={<FaCheckCircle size={12} />}
                      disabled={approveMutation.isPending}
                      onClick={() => approveMutation.mutate()}
                    >
                      {approveMutation.isPending ? "Đang duyệt..." : "Phê duyệt đội"}
                    </Button>

                    <Button
                      variant="primary"
                      type="button"
                      size="sm"
                      className="bg-danger hover:bg-danger/90"
                      icon={<FaTimesCircle size={12} />}
                      onClick={() => setRejectModalOpen(true)}
                    >
                      Từ chối
                    </Button>
                  </>
                )}

                {team.approvalStatus === "APPROVED" && team.status !== "DISBANDED" && (
                  <Button
                    variant="primary"
                    type="button"
                    size="sm"
                    className="bg-amber-600 hover:bg-amber-700"
                    icon={<FaExclamationTriangle size={12} />}
                    disabled={disbandMutation.isPending}
                    onClick={handleDisbandConfirm}
                  >
                    {disbandMutation.isPending ? "Đang giải tán..." : "Giải tán đội"}
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-2">
                {onEdit && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    icon={<FaEdit size={12} />}
                    onClick={() => {
                      onEdit(team);
                      onClose();
                    }}
                  >
                    Chỉnh sửa
                  </Button>
                )}

                <Button type="button" variant="outline" size="sm" onClick={onClose}>
                  Đóng
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex h-32 items-center justify-center text-sm text-slate-400">
            Không tìm thấy thông tin đội cứu hộ.
          </div>
        )}
      </Modal>

      {/* Reject Modal */}
      <RejectTeamModal
        open={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        teamId={teamId}
        teamName={team?.teamName}
        onSuccess={() => refetch()}
      />

      {/* Allocate Inventory Modal */}
      <AllocateInventoryModal
        open={allocateModalOpen}
        onClose={() => setAllocateModalOpen(false)}
        team={team ?? null}
      />
    </>
  );
}
