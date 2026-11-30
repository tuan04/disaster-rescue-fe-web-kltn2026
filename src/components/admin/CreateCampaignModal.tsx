import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import toast from "react-hot-toast";
import Modal from "@/components/ui/common/Modal";
import Button from "@/components/ui/common/Button";
import { createCampaign } from "@/services/campaignTeam";
import type { CampaignResponse } from "@/types/rescueTeam";
import FormField from "@/components/ui/common/FormField";

export default function CreateCampaignModal({ onClose, onCreated }: {
  onClose: () => void;
  onCreated: (campaign: CampaignResponse) => void;
}) {
  const client = useQueryClient();
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState(() => {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit",
    }).formatToParts(new Date());
    const part = (type: string) => parts.find(value => value.type === type)?.value;
    return `${part("year")}-${part("month")}-${part("day")}`;
  });
  const [error, setError] = useState("");
  const mutation = useMutation({
    mutationFn: createCampaign,
    onSuccess: (campaign) => {
      client.setQueryData<CampaignResponse[]>(["active-campaigns"], current =>
        [...(Array.isArray(current) ? current.filter(item => item.id !== campaign.id) : []), campaign]);
      void client.invalidateQueries({ queryKey: ["active-campaigns"] });
      void client.invalidateQueries({ queryKey: ["campaigns"] });
      toast.success(`Đã tạo chiến dịch ${campaign.code}`);
      onCreated(campaign);
      onClose();
    },
    onError: (cause) => {
      setError(isAxiosError(cause)
        ? cause.response?.data?.message || "Không thể tạo chiến dịch. Vui lòng thử lại."
        : cause.message);
    },
  });
  function submit(event: FormEvent) {
    event.preventDefault();
    if (mutation.isPending) return;
    if (!name.trim() || name.trim().length > 255 || !startDate) {
      setError("Nhập tên chiến dịch tối đa 255 ký tự và ngày bắt đầu.");
      return;
    }
    setError("");
    mutation.mutate({ name: name.trim(), startDate });
  }
  return <Modal open title="Tạo chiến dịch cứu hộ" onClose={() => { if (!mutation.isPending) onClose(); }}>
    <form onSubmit={submit} className="space-y-4">
      <label className="block text-sm font-semibold">Tên chiến dịch
        <FormField autoFocus required maxLength={255} value={name} disabled={mutation.isPending}
          onChange={event => setName(event.target.value)} placeholder="Ví dụ: Cứu hộ miền Trung"
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
      </label>
      <label className="block text-sm font-semibold">Ngày bắt đầu
        <FormField type="date" required value={startDate} disabled={mutation.isPending}
          onChange={event => setStartDate(event.target.value)}
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
      </label>
      <p className="text-xs text-slate-500">Mã chiến dịch được cấp tự động khi tạo, ví dụ CAM-CHMT-001. Chiến dịch mới ở trạng thái đang hoạt động.</p>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" disabled={mutation.isPending} onClick={onClose}>Hủy</Button>
        <Button type="submit" variant="primary" disabled={mutation.isPending}>{mutation.isPending ? "Đang tạo…" : "Tạo chiến dịch"}</Button>
      </div>
    </form>
  </Modal>;
}
