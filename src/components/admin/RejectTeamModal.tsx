import { useState } from "react";
import toast from "react-hot-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FaTimesCircle } from "react-icons/fa";

import Button from "@/components/ui/common/Button";
import Modal from "@/components/ui/common/Modal";
import { rejectTeam } from "@/services/campaignTeam";
import FormField from "@/components/ui/common/FormField";

interface RejectTeamModalProps {
  open: boolean;
  onClose: () => void;
  teamId: string | null;
  teamName?: string;
  onSuccess?: () => void;
}

export default function RejectTeamModal({
  open,
  onClose,
  teamId,
  teamName,
  onSuccess,
}: RejectTeamModalProps) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");

  const handleClose = () => {
    setReason("");
    onClose();
  };

  const mutation = useMutation({
    mutationFn: () => {
      if (!teamId) throw new Error("Không có ID đội cứu hộ");
      return rejectTeam(teamId, reason.trim());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rescue-teams"] });
      queryClient.invalidateQueries({ queryKey: ["rescue-team-detail", teamId] });
      toast.success(`Đã từ chối yêu cầu thành lập đội "${teamName || ""}"`);
      handleClose();
      onSuccess?.();
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Có lỗi xảy ra khi từ chối yêu cầu";
      toast.error(msg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      toast.error("Vui lòng nhập lý do từ chối");
      return;
    }
    mutation.mutate();
  };

  return (
    <Modal
      open={open}
      title={`Từ chối phê duyệt: ${teamName || "Đội cứu hộ"}`}
      size="md"
      onClose={handleClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Lý do từ chối <span className="text-danger">*</span>
          </label>
          <FormField as="textarea"
            required
            rows={4}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Nhập lý do từ chối duyệt đội cứu hộ này (VD: Thiếu phương tiện phù hợp, trùng lặp khu vực điều phối...)"
            className="w-full rounded-md border border-slate-300 bg-white p-3 text-sm text-text outline-none transition-colors focus:border-danger focus:ring-1 focus:ring-danger"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={mutation.isPending}
          >
            Hủy
          </Button>
          <Button variant="outline"
            type="submit"
            className="!bg-danger text-white hover:!bg-danger/90"
            disabled={mutation.isPending}
            icon={mutation.isPending ? undefined : <FaTimesCircle size={13} />}
          >
            {mutation.isPending ? "Đang xử lý..." : "Xác nhận từ chối"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
