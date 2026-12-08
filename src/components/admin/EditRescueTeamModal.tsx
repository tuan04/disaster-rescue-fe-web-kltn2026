import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FaCheckCircle, FaExclamationTriangle, FaTruck } from "react-icons/fa";

import Button from "@/components/ui/common/Button";
import Modal from "@/components/ui/common/Modal";
import { disbandTeam, updateCampaignTeam } from "@/services/campaignTeam";
import {
  COMMON_RESCUE_VEHICLES,
  type TeamResponse,
  type UpdateTeamRequest,
} from "@/types/rescueTeam";
import FormField from "@/components/ui/common/FormField";

interface EditRescueTeamModalProps {
  open: boolean;
  onClose: () => void;
  team: TeamResponse | null;
  onSuccess?: () => void;
}

export default function EditRescueTeamModal({
  open,
  onClose,
  team,
  onSuccess,
}: EditRescueTeamModalProps) {
  const queryClient = useQueryClient();

  const [teamName, setTeamName] = useState("");
  const [selectedVehicles, setSelectedVehicles] = useState<string[]>([]);

  useEffect(() => {
    if (team) {
      setTeamName(team.teamName || "");
      setSelectedVehicles(team.vehicles || []);
    }
  }, [team]);

  const toggleVehicle = (vehicleValue: string) => {
    setSelectedVehicles((prev) =>
      prev.includes(vehicleValue)
        ? prev.filter((v) => v !== vehicleValue)
        : [...prev, vehicleValue],
    );
  };

  const mutation = useMutation({
    mutationFn: (data: UpdateTeamRequest) => {
      if (!team) throw new Error("Không tìm thấy thông tin đội cứu hộ");
      return updateCampaignTeam(team.id, data);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["rescue-teams"] });
      queryClient.invalidateQueries({ queryKey: ["rescue-team-detail", team?.id] });
      toast.success(`Cập nhật đội "${res.teamName}" thành công!`);
      onClose();
      onSuccess?.();
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Có lỗi xảy ra khi cập nhật đội cứu hộ";
      toast.error(msg);
    },
  });

  const disbandMutation = useMutation({
    mutationFn: () => {
      if (!team) throw new Error("Không tìm thấy thông tin đội cứu hộ");
      return disbandTeam(team.id);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["rescue-teams"] });
      queryClient.invalidateQueries({ queryKey: ["rescue-team-detail", team?.id] });
      toast.success(`Đã giải tán đội cứu hộ "${res.teamName}"!`);
      onClose();
      onSuccess?.();
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Có lỗi xảy ra khi giải tán đội";
      toast.error(msg);
    },
  });

  const handleDisbandConfirm = () => {
    if (!team) return;
    if (
      window.confirm(
        `Bạn có chắc chắn muốn giải tán đội cứu hộ "${team.teamName}"? Hành động này sẽ chuyển trạng thái đội sang Đã giải tán.`,
      )
    ) {
      disbandMutation.mutate();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!team) return;

    if (!teamName.trim()) {
      toast.error("Vui lòng nhập tên đội cứu hộ");
      return;
    }

    const payload: UpdateTeamRequest = {
      teamName: teamName.trim(),
      vehicles: selectedVehicles,
    };

    mutation.mutate(payload);
  };

  return (
    <Modal
      open={open && Boolean(team)}
      title={team ? `Chỉnh sửa: ${team.teamName}` : "Chỉnh sửa đội cứu hộ"}
      size="xl"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label="Mã đội cứu hộ"
            labelClassName="text-xs font-semibold text-slate-700"
            fieldSize="sm"
            type="text"
            value={team?.code || "Chưa có mã"}
            disabled
          />

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Tên đội cứu hộ <span className="text-danger">*</span>
            </label>
            <FormField
              type="text"
              required
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-text outline-none transition-colors focus:border-secondary focus:ring-1 focus:ring-secondary"
            />
          </div>
        </div>

        {/* Vehicles */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <FaTruck className="text-slate-500" />
            <span>Phương tiện cứu hộ</span>
          </label>
          <div className="flex flex-wrap gap-2 pt-1">
            {COMMON_RESCUE_VEHICLES.map((vehicle) => {
              const isSelected = selectedVehicles.includes(vehicle.value);
              return (
                <Button variant="unstyled"
                  type="button"
                  key={vehicle.value}
                  onClick={() => toggleVehicle(vehicle.value)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${
                    isSelected
                      ? "border-secondary bg-secondary/10 text-secondary"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-slate-100"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isSelected ? "bg-secondary" : "bg-slate-300"
                    }`}
                  />
                  {vehicle.label}
                </Button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
          <div>
            {team && team.approvalStatus === "APPROVED" && team.status !== "DISBANDED" && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                className="bg-amber-600 hover:bg-amber-700"
                icon={<FaExclamationTriangle size={12} />}
                disabled={mutation.isPending || disbandMutation.isPending}
                onClick={handleDisbandConfirm}
              >
                {disbandMutation.isPending ? "Đang giải tán..." : "Giải tán đội"}
              </Button>
            )}
          </div>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={mutation.isPending || disbandMutation.isPending}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={mutation.isPending || disbandMutation.isPending}
              icon={mutation.isPending ? undefined : <FaCheckCircle size={13} />}
            >
              {mutation.isPending ? "Đang lưu..." : "Lưu thay đổi"}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
