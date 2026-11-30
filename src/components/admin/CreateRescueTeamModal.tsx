import { useState } from "react";
import toast from "react-hot-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FaCheckCircle, FaTruck } from "react-icons/fa";

import Button from "@/components/ui/common/Button";
import Modal from "@/components/ui/common/Modal";
import { createTeamByAdmin, getActiveCampaigns } from "@/services/campaignTeam";
import { getUserNames } from "@/services/user";
import {
  COMMON_RESCUE_VEHICLES,
  type CreateTeamByAdminRequest,
} from "@/types/rescueTeam";
import FormField from "@/components/ui/common/FormField";

interface CreateRescueTeamModalProps {
  open: boolean;
  onClose: () => void;
}

export default function CreateRescueTeamModal({
  open,
  onClose,
}: CreateRescueTeamModalProps) {
  const queryClient = useQueryClient();

  // Form states
  const [teamName, setTeamName] = useState("");
  const [campaignId, setCampaignId] = useState("");
  const [leaderId, setLeaderId] = useState("");
  const [selectedVehicles, setSelectedVehicles] = useState<string[]>([]);

  // Fetch active campaigns for selection
  const { data: campaignsData = [], isLoading: isLoadingCampaigns } = useQuery({
    queryKey: ["active-campaigns"],
    queryFn: getActiveCampaigns,
    staleTime: 5 * 60 * 1000,
    enabled: open,
  });

  const campaigns = Array.isArray(campaignsData) ? campaignsData : [];

  // Fetch users for leader dropdown
  const { data: userOptionsData = [], isLoading: isLoadingUsers } = useQuery({
    queryKey: ["user-names"],
    queryFn: getUserNames,
    staleTime: 5 * 60 * 1000,
    enabled: open,
  });

  const userOptions = Array.isArray(userOptionsData) ? userOptionsData : [];

  const resetForm = () => {
    setTeamName("");
    setCampaignId("");
    setLeaderId("");
    setSelectedVehicles([]);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const toggleVehicle = (vehicleValue: string) => {
    setSelectedVehicles((prev) =>
      prev.includes(vehicleValue)
        ? prev.filter((v) => v !== vehicleValue)
        : [...prev, vehicleValue],
    );
  };

  const mutation = useMutation({
    mutationFn: (data: CreateTeamByAdminRequest) => createTeamByAdmin(data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["rescue-teams"] });
      toast.success(`Tạo đội cứu hộ "${res.teamName}" thành công!`);
      handleClose();
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Có lỗi xảy ra khi tạo đội cứu hộ";
      toast.error(msg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!teamName.trim()) {
      toast.error("Vui lòng nhập tên đội cứu hộ");
      return;
    }
    if (!campaignId) {
      toast.error("Vui lòng chọn chiến dịch cứu trợ");
      return;
    }
    if (!leaderId) {
      toast.error("Vui lòng chọn đội trưởng phụ trách");
      return;
    }

    const payload: CreateTeamByAdminRequest = {
      teamName: teamName.trim(),
      campaignId,
      leaderId,
      vehicles: selectedVehicles,
    };

    mutation.mutate(payload);
  };

  return (
    <Modal
      open={open}
      title="Tạo mới đội cứu hộ"
      size="xl"
      onClose={handleClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Basic Information */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Tên đội cứu hộ <span className="text-danger">*</span>
            </label>
            <FormField
              type="text"
              required
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="VD: Đội Cứu nạn Thuyền buồm 01, Biệt đội SOS Miền Trung..."
              className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-text outline-none transition-colors focus:border-secondary focus:ring-1 focus:ring-secondary"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Chiến dịch cứu trợ <span className="text-danger">*</span>
            </label>
            <FormField as="select"
              required
              value={campaignId}
              onChange={(e) => setCampaignId(e.target.value)}
              disabled={isLoadingCampaigns}
              className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-text outline-none transition-colors focus:border-secondary focus:ring-1 focus:ring-secondary disabled:bg-slate-50 disabled:text-slate-400"
            >
              <option value="">-- Chọn chiến dịch đang hoạt động --</option>
              {campaigns.map((camp) => (
                <option key={camp.id} value={camp.id}>
                  {camp.code ? `${camp.code} — ${camp.name}` : camp.name}
                </option>
              ))}
            </FormField>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Đội trưởng phụ trách <span className="text-danger">*</span>
            </label>
            <FormField as="select"
              required
              value={leaderId}
              onChange={(e) => setLeaderId(e.target.value)}
              disabled={isLoadingUsers}
              className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-text outline-none transition-colors focus:border-secondary focus:ring-1 focus:ring-secondary disabled:bg-slate-50 disabled:text-slate-400"
            >
              <option value="">-- Chọn người dùng làm đội trưởng --</option>
              {userOptions.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </FormField>
          </div>
        </div>

        {/* Vehicle Selection */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <FaTruck className="text-slate-500" />
            <span>Phương tiện cứu nạn trang bị</span>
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
          <p className="mt-1 text-[11px] text-slate-400">
            Chọn các phương tiện mà đội cứu hộ sở hữu hoặc được trang bị sẵn.
          </p>
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={mutation.isPending}
          >
            Hủy
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={mutation.isPending}
            icon={
              mutation.isPending ? undefined : <FaCheckCircle size={13} />
            }
          >
            {mutation.isPending ? "Đang tạo..." : "Tạo đội cứu hộ"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
