import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { FaFlag, FaPlus, FaRedo, FaSearch } from "react-icons/fa";
import { AdminButton, AdminCard, StatusTag } from "@/components/ui/admin/AdminUi";
import EditCampaignModal from "@/components/admin/EditCampaignModal";
import type { CampaignResponse } from "@/types/rescueTeam";
import CreateCampaignModal from "@/components/admin/CreateCampaignModal";
import { getCampaigns } from "@/services/campaignTeam";

function dateLabel(value?: string) {
  if (!value) return "—";
  const parts = value.split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : value;
}

export default function Campaigns() {
  const [search, setSearch] = useState("");
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<CampaignResponse | null>(null);
  const query = useQuery({
    queryKey: ["campaigns", keyword, page, size],
    queryFn: ({ signal }) => getCampaigns(keyword, page, size, signal),
  });
  const data = query.data;
  function submit(event: FormEvent) {
    event.preventDefault();
    setKeyword(search.trim());
    setPage(0);
  }
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900"><FaFlag /> Quản lý chiến dịch</h1>
        <p className="mt-1 text-sm text-slate-500">Danh sách chiến dịch đang hoạt động và đã kết thúc.</p>
      </div>
      <div className="flex gap-2">
        <AdminButton icon={<FaRedo />} disabled={query.isFetching} onClick={() => void query.refetch()}>Làm mới</AdminButton>
        <AdminButton variant="primary" icon={<FaPlus />} onClick={() => setCreating(true)}>Tạo chiến dịch</AdminButton>
      </div>
    </div>
    <AdminCard>
      <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
        <label className="min-w-60 flex-1 text-sm font-semibold text-slate-700">Tìm theo tên hoặc mã chiến dịch
          <input value={search} onChange={event => setSearch(event.target.value)} maxLength={255}
            placeholder="Ví dụ: CAM-CHMT-001 hoặc Cứu hộ miền Trung"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
        </label>
        <AdminButton type="submit" variant="primary" icon={<FaSearch />}>Tìm kiếm</AdminButton>
        {keyword && <AdminButton onClick={() => { setSearch(""); setKeyword(""); setPage(0); }}>Xóa bộ lọc</AdminButton>}
      </form>
    </AdminCard>
    <AdminCard>
      {query.isPending ? <p role="status" className="py-10 text-center text-slate-500">Đang tải chiến dịch…</p>
        : query.isError ? <div role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">
          Không tải được danh sách chiến dịch. <button onClick={() => void query.refetch()} className="underline">Thử lại</button>
        </div> : <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600"><tr>
                {["Mã chiến dịch", "Tên chiến dịch", "Ngày bắt đầu", "Ngày kết thúc", "Trạng thái", "Thao tác"].map(label =>
                  <th key={label} scope="col" className="px-4 py-3 font-semibold">{label}</th>)}
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data?.content.map(campaign => <tr key={campaign.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-4 font-mono select-all">{campaign.code || "Chưa có mã"}</td>
                  <td className="min-w-48 px-4 py-4 font-medium">{campaign.name}</td>
                  <td className="whitespace-nowrap px-4 py-4">{dateLabel(campaign.startDate)}</td>
                  <td className="whitespace-nowrap px-4 py-4">{dateLabel(campaign.endDate)}</td>
                  <td className="px-4 py-4"><StatusTag tone={campaign.status === "ACTIVE" ? "success" : "default"}>
                    {campaign.status === "ACTIVE" ? "Đang hoạt động" : campaign.status === "CLOSED" ? "Đã kết thúc" : campaign.status || "Chưa rõ"}
                  </StatusTag></td>
                  <td className="px-4 py-4"><AdminButton size="sm" onClick={() => setEditing(campaign)}>Chỉnh sửa</AdminButton></td>
                </tr>)}
                {!data?.content.length && <tr><td colSpan={6} className="py-12 text-center text-slate-500">
                  {keyword ? "Không có chiến dịch phù hợp với tên hoặc mã đã nhập." : "Chưa có chiến dịch trong trang này."}
                </td></tr>}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-sm">
            <div className="flex items-center gap-2">
              <label htmlFor="campaign-page-size">Số dòng</label>
              <select id="campaign-page-size" value={size} onChange={event => { setSize(Number(event.target.value)); setPage(0); }} className="rounded border border-slate-300 p-1">
                {[10, 20, 50].map(value => <option key={value} value={value}>{value}</option>)}
              </select>
              <span>Tổng {data?.totalElements ?? 0} chiến dịch</span>
            </div>
            <div className="flex items-center gap-3">
              <AdminButton size="sm" disabled={page === 0 || query.isFetching} onClick={() => setPage(value => value - 1)}>Trang trước</AdminButton>
              <span>Trang {page + 1} / {Math.max(1, data?.totalPages ?? 0)}</span>
              <AdminButton size="sm" disabled={!data || data.isLast || query.isFetching} onClick={() => setPage(value => value + 1)}>Trang sau</AdminButton>
            </div>
          </div>
        </>}
    </AdminCard>
    <Link to="/admin/rescue-teams" className="inline-block text-sm font-medium text-cyan-700 hover:underline">Đi đến quản lý đội cứu hộ →</Link>
    {editing && <EditCampaignModal key={editing.id} campaign={editing} onClose={() => setEditing(null)} />}
    {creating && <CreateCampaignModal onClose={() => setCreating(false)} onCreated={() => { setSearch(""); setKeyword(""); setPage(0); }} />}
  </div>;
}
