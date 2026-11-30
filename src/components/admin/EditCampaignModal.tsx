import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import toast from "react-hot-toast";
import Modal from "@/components/ui/common/Modal";
import Button from "@/components/ui/common/Button";
import { updateCampaign } from "@/services/campaignTeam";
import type { CampaignResponse, UpdateCampaignRequest } from "@/types/rescueTeam";
import FormField from "@/components/ui/common/FormField";

export default function EditCampaignModal({ campaign, onClose }: {
  campaign: CampaignResponse;
  onClose: () => void;
}) {
  const client = useQueryClient();
  const [name, setName] = useState(campaign.name);
  const [startDate, setStartDate] = useState(campaign.startDate || "");
  const [endDate, setEndDate] = useState(campaign.endDate || "");
  const [status, setStatus] = useState<"ACTIVE" | "CLOSED">(campaign.status === "CLOSED" ? "CLOSED" : "ACTIVE");
  const [error, setError] = useState("");
  const mutation = useMutation({
    mutationFn: (request: UpdateCampaignRequest) => updateCampaign(campaign.id, request),
    onSuccess: () => {
      for (const key of ["campaigns", "active-campaigns", "rescue-teams", "rescue-team-detail", "dashboard"]) {
        void client.invalidateQueries({ queryKey: [key] });
      }
      toast.success("Đã cập nhật chiến dịch");
      onClose();
    },
    onError: (cause) => setError(isAxiosError(cause)
      ? cause.response?.data?.message || "Không thể cập nhật chiến dịch. Vui lòng thử lại."
      : cause.message),
  });
  function submit(event: FormEvent) {
    event.preventDefault();
    if (mutation.isPending) return;
    if (!name.trim() || name.trim().length > 255 || !startDate) {
      setError("Nhập tên chiến dịch tối đa 255 ký tự và ngày bắt đầu.");
      return;
    }
    if (endDate && endDate < startDate) {
      setError("Ngày kết thúc không được trước ngày bắt đầu.");
      return;
    }
    setError("");
    mutation.mutate({ name: name.trim(), startDate, status,
      ...(endDate ? { endDate } : { clearEndDate: true }),
    });
  }
  const inputClass = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal";
  return <Modal open title="Chỉnh sửa chiến dịch" onClose={() => { if (!mutation.isPending) onClose(); }}>
    <form onSubmit={submit} className="space-y-4">
      <p className="rounded-lg bg-slate-50 p-3 text-sm">Mã chiến dịch: <span className="font-mono font-semibold select-all">{campaign.code || "Chưa có mã"}</span></p>
      <fieldset disabled={mutation.isPending} className="space-y-4">
        <label className="block text-sm font-semibold">Tên chiến dịch
          <FormField required maxLength={255} value={name} onChange={event => setName(event.target.value)} className={inputClass} />
        </label>
        <label className="block text-sm font-semibold">Ngày bắt đầu
          <FormField required type="date" value={startDate} onChange={event => setStartDate(event.target.value)} className={inputClass} />
        </label>
        <label className="block text-sm font-semibold">Ngày kết thúc (không bắt buộc)
          <FormField type="date" min={startDate || undefined} value={endDate} onChange={event => setEndDate(event.target.value)} className={inputClass} />
          <span className="mt-1 block text-xs font-normal text-slate-500">Để trống để xóa ngày kết thúc đã đặt.</span>
        </label>
        <label className="block text-sm font-semibold">Trạng thái
          <FormField as="select" value={status} onChange={event => setStatus(event.target.value as "ACTIVE" | "CLOSED")} className={inputClass}>
            <option value="ACTIVE">Đang hoạt động</option>
            <option value="CLOSED">Đã kết thúc</option>
          </FormField>
        </label>
      </fieldset>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>Hủy</Button>
        <Button type="submit" variant="primary" disabled={mutation.isPending}>{mutation.isPending ? "Đang lưu…" : "Lưu thay đổi"}</Button>
      </div>
    </form>
  </Modal>;
}
