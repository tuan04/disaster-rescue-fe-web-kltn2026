import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  FaBoxes,
  FaCheckCircle,
  FaEdit,
  FaExclamationTriangle,
  FaPhoneAlt,
  FaTimesCircle,
  FaTruck,
  FaUser,
} from "react-icons/fa";

import { AdminButton, StatusTag } from "@/components/ui/admin/AdminUi";
import Modal from "@/components/ui/common/Modal";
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
              <StatusTag
                tone={teamApprovalStatusMeta[team.approvalStatus]?.tone || "default"}
              >
                Phê duyệt: {teamApprovalStatusMeta[team.approvalStatus]?.label || team.approvalStatus}
              </StatusTag>

              <StatusTag tone={teamStatusMeta[team.status]?.tone || "default"}>
                Hoạt động: {teamStatusMeta[team.status]?.label || team.status}
              </StatusTag>

              {team.campaignName && (
                <span className="rounded bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-700 ring-1 ring-inset ring-sky-200">
                  Chiến dịch: {team.campaignName}
                </span>
              )}
            </div>

            {/* Information Grid */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-lg bg-slate-50 p-4 border border-slate-200/60 text-sm">
              <div>
                <span className="text-xs text-slate-400 block">Mã đội cứu hộ</span>
                <span className="font-mono text-xs text-slate-700 select-all">
                  {team.code || "Chưa có mã"}
                </span>
              </div>

              <div>
                <span className="text-xs text-slate-400 block">Tên đội cứu hộ</span>
                <span className="font-semibold text-text">{team.teamName}</span>
              </div>

              <div>
                <span className="text-xs text-slate-400 block">Đội trưởng phụ trách</span>
                <div className="flex items-center gap-2 pt-0.5">
                  <FaUser className="text-slate-400 text-xs" />
                  <span className="font-medium text-text">
                    {team.leaderName || "Chưa có thông tin"}
                  </span>
                </div>
                {team.leaderId && (
                  <span className="block font-mono text-[11px] text-slate-400 select-all mt-0.5">
                    UID: {team.leaderId}
                  </span>
                )}
              </div>

              <div>
                <span className="text-xs text-slate-400 block">Số điện thoại liên lạc</span>
                <div className="flex items-center gap-2 pt-0.5">
                  <FaPhoneAlt className="text-secondary text-xs" />
                  <a
                    href={`tel:${team.leaderPhone}`}
                    className="font-medium text-secondary hover:underline"
                  >
                    {team.leaderPhone || "Chưa cập nhật"}
                  </a>
                </div>
              </div>

              <div>
                <span className="text-xs text-slate-400 block">Thời gian gửi yêu cầu</span>
                <span className="text-xs text-slate-600">
                  {team.requestedAt ? formatDateTime(team.requestedAt) : "-"}
                </span>
              </div>

              <div>
                <span className="text-xs text-slate-400 block">Thời gian tạo</span>
                <span className="text-xs text-slate-600">
                  {team.createdAt ? formatDateTime(team.createdAt) : "-"}
                </span>
              </div>

              {team.reviewedAt && (
                <div>
                  <span className="text-xs text-slate-400 block">Thời gian phê duyệt</span>
                  <span className="text-xs text-slate-600">
                    {formatDateTime(team.reviewedAt)}
                  </span>
                </div>
              )}

              {team.rejectionReason && (
                <div className="sm:col-span-2 rounded-md bg-red-50 p-3 border border-red-200">
                  <span className="text-xs font-semibold text-danger block flex items-center gap-1.5 mb-1">
                    <FaExclamationTriangle />
                    <span>Lý do từ chối yêu cầu</span>
                  </span>
                  <p className="text-xs text-danger/90">{team.rejectionReason}</p>
                </div>
              )}
            </div>

            {/* Vehicles section */}
            <div>
              <span className="text-xs font-semibold text-slate-700 block mb-2 flex items-center gap-1.5">
                <FaTruck className="text-slate-500" />
                <span>Phương tiện cứu nạn được trang bị ({team.vehicles?.length || 0})</span>
              </span>
              {team.vehicles && team.vehicles.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {team.vehicles.map((v) => (
                    <span
                      key={v}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
                      {getVehicleLabel(v)}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">Chưa đăng ký phương tiện cứu hộ nào.</p>
              )}
            </div>

            {/* Team Mobile Inventory section */}
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
                <div className="flex items-center gap-2">
                  <FaBoxes className="text-cyan-700" size={14} />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Vật tư cứu trợ trang bị ({teamInventories.length} mặt hàng)
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">Kho lưu động của đội</span>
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
                      {inv.itemImageUrl ? (
                        <img
                          src={inv.itemImageUrl}
                          alt={inv.itemName}
                          className="h-10 w-10 rounded-md border border-slate-200 object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-cyan-600">
                          <FaBoxes size={18} />
                        </div>
                      )}
                      <div className="min-w-0 flex-1 text-xs">
                        <p className="truncate font-semibold text-slate-800">
                          {inv.itemName}
                        </p>
                        <p className="mt-0.5 text-slate-500">
                          Số lượng:{" "}
                          <span className="font-mono font-bold text-cyan-700">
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
                    <AdminButton
                      type="button"
                      variant="primary"
                      size="sm"
                      icon={<FaCheckCircle size={12} />}
                      disabled={approveMutation.isPending}
                      onClick={() => approveMutation.mutate()}
                    >
                      {approveMutation.isPending ? "Đang duyệt..." : "Phê duyệt đội"}
                    </AdminButton>

                    <AdminButton
                      type="button"
                      size="sm"
                      className="!bg-danger text-white hover:!bg-danger/90 h-8 px-2.5 text-xs"
                      icon={<FaTimesCircle size={12} />}
                      onClick={() => setRejectModalOpen(true)}
                    >
                      Từ chối
                    </AdminButton>
                  </>
                )}

                {team.approvalStatus === "APPROVED" && team.status !== "DISBANDED" && (
                  <AdminButton
                    type="button"
                    size="sm"
                    className="!bg-amber-600 text-white hover:!bg-amber-700 h-8 px-2.5 text-xs"
                    icon={<FaExclamationTriangle size={12} />}
                    disabled={disbandMutation.isPending}
                    onClick={handleDisbandConfirm}
                  >
                    {disbandMutation.isPending ? "Đang giải tán..." : "Giải tán đội"}
                  </AdminButton>
                )}
              </div>

              <div className="flex items-center gap-2">
                {onEdit && (
                  <AdminButton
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
                  </AdminButton>
                )}

                <AdminButton type="button" variant="outline" size="sm" onClick={onClose}>
                  Đóng
                </AdminButton>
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
    </>
  );
}
