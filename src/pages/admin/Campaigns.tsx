import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { FaEdit, FaPlus, FaRedo, FaSearch } from "react-icons/fa";
import { DataTable, type DataTableColumn } from "@/components/ui/admin/AdminUi";
import Section from "@/components/ui/common/Section";
import FormField from "@/components/ui/common/FormField";
import Pagination from "@/components/ui/common/Pagination";
import EditCampaignModal from "@/components/admin/EditCampaignModal";
import type { CampaignResponse } from "@/types/rescueTeam";
import CreateCampaignModal from "@/components/admin/CreateCampaignModal";
import { getCampaigns } from "@/services/campaignTeam";
import Button from "@/components/ui/common/Button";
import PageTitle from "@/components/ui/common/PageTitle";
import Tag from "@/components/ui/common/Tag";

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
    <PageTitle
      title="Quản lý chiến dịch"
      subtitle="Danh sách chiến dịch đang hoạt động và đã kết thúc."
      actions={
        <>
          <Button variant="outline" icon={<FaRedo />} disabled={query.isFetching} onClick={() => void query.refetch()}>Làm mới</Button>
          <Button variant="primary" icon={<FaPlus />} onClick={() => setCreating(true)}>Tạo chiến dịch</Button>
        </>
      }
    />
    <Section>
      <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
        <FormField
          containerClassName="min-w-60 flex-1"
          label="Tìm theo tên hoặc mã chiến dịch"
          labelClassName="text-sm font-semibold text-slate-700"
          icon={<FaSearch size={13} />}
          value={search}
          onChange={event => setSearch(event.target.value)}
          maxLength={255}
          placeholder="Ví dụ: CAM-CHMT-001 hoặc Cứu hộ miền Trung"
          className="rounded-lg font-normal"
        />
        <Button type="submit" variant="primary" icon={<FaSearch />}>Tìm kiếm</Button>
        {keyword && <Button variant="outline" onClick={() => { setSearch(""); setKeyword(""); setPage(0); }}>Xóa bộ lọc</Button>}
      </form>
    </Section>
    <Section padding="none" className="overflow-hidden">
      {query.isPending ? <p role="status" className="px-5 py-10 text-center text-slate-500">Đang tải chiến dịch…</p>
        : query.isError ? <div role="alert" className="m-5 rounded-lg bg-red-50 p-4 text-red-700">
          Không tải được danh sách chiến dịch. <Button variant="unstyled" onClick={() => void query.refetch()} className="underline">Thử lại</Button>
        </div> : <>
          {data?.content.length ? (
            <DataTable
              columns={[
                {
                  key: "code",
                  title: "Mã chiến dịch",
                  className: "whitespace-nowrap font-mono select-all",
                  render: (campaign) => campaign.code || "Chưa có mã",
                },
                {
                  key: "name",
                  title: "Tên chiến dịch",
                  className: "min-w-48 font-medium",
                  render: (campaign) => campaign.name,
                },
                {
                  key: "startDate",
                  title: "Ngày bắt đầu",
                  className: "whitespace-nowrap",
                  render: (campaign) => dateLabel(campaign.startDate),
                },
                {
                  key: "endDate",
                  title: "Ngày kết thúc",
                  className: "whitespace-nowrap",
                  render: (campaign) => dateLabel(campaign.endDate),
                },
                {
                  key: "status",
                  title: "Trạng thái",
                  render: (campaign) => (
                    <Tag tone={campaign.status === "ACTIVE" ? "success" : "default"}>
                      {campaign.status === "ACTIVE"
                        ? "Đang hoạt động"
                        : campaign.status === "CLOSED"
                          ? "Đã kết thúc"
                          : campaign.status || "Chưa rõ"}
                    </Tag>
                  ),
                },
                {
                  key: "actions",
                  title: "Thao tác",
                  render: (campaign) => (
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-amber-600 hover:bg-amber-50 hover:text-amber-700"
                        icon={<FaEdit size={14} />}
                        onClick={() => setEditing(campaign)}
                        title="Chỉnh sửa"
                        aria-label="Chỉnh sửa"
                      />
                    </div>
                  ),
                },
              ] satisfies DataTableColumn<CampaignResponse & { key: string }>[]}
              rows={data.content.map((campaign) => ({ ...campaign, key: campaign.id }))}
            />
          ) : (
            <p className="py-12 text-center text-sm text-slate-500">
              {keyword ? "Không có chiến dịch phù hợp với tên hoặc mã đã nhập." : "Chưa có chiến dịch trong trang này."}
            </p>
          )}
          <Pagination
            page={page}
            size={size}
            totalPages={data?.totalPages ?? 1}
            totalElements={data?.totalElements ?? 0}
            currentCount={data?.content.length ?? 0}
            itemLabel="chiến dịch"
            loading={query.isFetching}
            isLast={!data || data.isLast}
            onPageChange={setPage}
            onSizeChange={(nextSize) => {
              setSize(nextSize);
              setPage(0);
            }}
          />
        </>}
    </Section>
    <Link to="/admin/rescue-teams" className="inline-block text-sm font-medium text-cyan-700 hover:underline">Đi đến quản lý đội cứu hộ →</Link>
    {editing && <EditCampaignModal key={editing.id} campaign={editing} onClose={() => setEditing(null)} />}
    {creating && <CreateCampaignModal onClose={() => setCreating(false)} onCreated={() => { setSearch(""); setKeyword(""); setPage(0); }} />}
  </div>;
}
