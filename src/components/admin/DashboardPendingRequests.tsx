import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { FiActivity, FiBell, FiChevronRight, FiClock, FiMapPin, FiRefreshCw, FiZap } from "react-icons/fi";
import { getDashboardWaitingRequests } from "@/services/dashboard";
import type { EmergencyLevel, MapPointDetailRes } from "@/types/mapPoint";
import RescueDetailModal, { type RescueRequestRow } from "./RescueDetailModal";
import AssignRescueModal from "./AssignRescueModal";

type SosPoint = Extract<MapPointDetailRes, { pointType: "SOS" }>;
const levels = {
  HIGH: { label: "Khẩn cấp", className: "bg-red-100 text-red-600" },
  MEDIUM: { label: "Ưu tiên", className: "bg-amber-100 text-amber-700" },
  LOW: { label: "Thấp", className: "bg-slate-100 text-slate-600" },
};

function toRow(point: SosPoint): RescueRequestRow {
  return {
    key: point.id, id: point.id, code: point.detail.code, address: point.address || "Chưa có địa chỉ",
    latitude: point.latitude, longitude: point.longitude, createdAt: point.createdAt,
    reporterPhone: point.detail.reporterPhone || "", content: point.detail.content || "Chưa có mô tả",
    emergencyLevel: point.detail.emergencyLevel, source: point.detail.source,
    status: point.detail.status, raw: point,
  };
}

function waitingTime(value: string, now: number): string {
  // Backend LocalDateTime has no offset; rescue operations use Vietnam time.
  const timestamp = Date.parse(/[zZ]$|[+-]\d{2}:?\d{2}$/.test(value) ? value : `${value}+07:00`);
  if (!Number.isFinite(timestamp)) return "Chưa rõ thời gian gửi";
  const minutes = Math.max(0, Math.floor((now - timestamp) / 60_000));
  if (minutes < 1) return "Vừa gửi";
  if (minutes < 60) return `Chờ ${minutes} phút`;
  if (minutes < 1440) return `Chờ ${Math.floor(minutes / 60)} giờ ${minutes % 60} phút`;
  return `Chờ ${Math.floor(minutes / 1440)} ngày ${Math.floor(minutes % 1440 / 60)} giờ`;
}

function hasCoordinates(row: RescueRequestRow) {
  return Number.isFinite(row.latitude) && Number.isFinite(row.longitude)
    && Math.abs(row.latitude) <= 90 && Math.abs(row.longitude) <= 180
    && !(row.latitude === 0 && row.longitude === 0);
}

export default function DashboardPendingRequests({ total }: { total?: number }) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [level, setLevel] = useState<EmergencyLevel | "">("");
  const [detail, setDetail] = useState<RescueRequestRow | null>(null);
  const [assigning, setAssigning] = useState<RescueRequestRow | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const query = useQuery({
    queryKey: ["dashboard", "waiting-requests", page, level],
    queryFn: ({ signal }) => getDashboardWaitingRequests(page, level || undefined, signal),
    staleTime: 15_000,
    retry: false,
  });
  const rows = query.data?.content.map(toRow) ?? [];
  function onAssigned() {
    setDetail(null);
    void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    void queryClient.invalidateQueries({ queryKey: ["rescue-teams"] });
    void queryClient.invalidateQueries({ queryKey: ["admin-sos-requests"] });
    void queryClient.invalidateQueries({ queryKey: ["nearby-campaign-teams"] });
  }
  return <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_3px_14px_rgba(15,23,42,0.05)]" aria-labelledby="pending-heading">
    <h2 id="pending-heading" className="mb-4 flex items-center gap-2 text-lg font-bold">
      <FiBell /> Yêu cầu cần xử lý
      <span title="Tổng ca chờ tiếp nhận, mọi mức độ" className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">{total ?? "—"}</span>
    </h2>
    <div className="mb-3 flex items-center justify-between gap-2 text-xs">
      <label className="flex items-center gap-2 text-slate-600">Mức độ
        <select value={level} onChange={event => { setLevel(event.target.value as EmergencyLevel | ""); setPage(0); }} className="rounded-lg border border-slate-200 bg-white p-2">
          <option value="">Tất cả</option><option value="HIGH">Khẩn cấp</option><option value="MEDIUM">Ưu tiên</option><option value="LOW">Thấp</option>
        </select>
      </label>
      <button type="button" aria-label="Làm mới yêu cầu cần xử lý" disabled={query.isFetching} onClick={() => { void query.refetch(); }} className="rounded-lg p-2 text-teal-700 hover:bg-teal-50 disabled:opacity-50"><FiRefreshCw className={query.isFetching ? "animate-spin" : ""} /></button>
    </div>
    <p className="mb-3 text-xs text-slate-500">Yêu cầu gửi trước hiển thị trước · Đã loại ca đang được phân công.</p>
    <div className="max-h-[410px] space-y-3 overflow-y-auto p-1" aria-busy={query.isFetching}>
      {query.isPending ? <p role="status" className="py-10 text-center text-sm text-slate-500">Đang tải yêu cầu và kiểm tra phân công…</p>
        : query.isError ? <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">Không tải hoặc xác minh được danh sách yêu cầu. <button type="button" onClick={() => { void query.refetch(); }} className="font-semibold underline">Thử lại</button></div>
        : rows.length === 0 ? <p role="status" className="py-10 text-center text-sm text-slate-500">Trang này không có yêu cầu chưa phân công.{!query.data?.last && " Chọn trang tiếp theo để xem thêm."}</p>
        : rows.map(row => {
          const meta = levels[row.emergencyLevel];
          const validLocation = hasCoordinates(row);
          return <article key={row.id} className={`rounded-xl border p-3.5 ${row.emergencyLevel === "HIGH" ? "border-red-200 bg-red-50/30" : "border-slate-200"}`}>
            <button type="button" onClick={() => setDetail(row)} className="flex w-full items-start gap-3 text-left" aria-label={`Xem yêu cầu ${row.code || "Chưa có mã"}`}>
              <span className="rounded-xl bg-sky-50 p-3 text-sky-800"><FiActivity size={23} /></span>
              <span className="min-w-0 flex-1"><span title={row.code} className="font-bold">#{row.code || "Chưa có mã"}</span><span className="mt-1 line-clamp-2 break-words text-sm">{row.content}</span></span>
              <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold ${meta?.className ?? "bg-slate-100 text-slate-600"}`}><FiZap />{meta?.label ?? "Chưa đánh giá"}</span><FiChevronRight className="shrink-0 text-slate-400" />
            </button>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
              <span className="inline-flex min-w-0 items-center gap-1" title={row.address}><FiMapPin className="shrink-0" /><span className="line-clamp-2 break-words">{row.address}</span></span>
              <span className="inline-flex items-center gap-1" title={row.createdAt}><FiClock />{waitingTime(row.createdAt, now)}</span>
              <button type="button" disabled={!validLocation || query.isFetching} onClick={() => setAssigning(row)} className="ml-auto rounded-lg bg-teal-700 px-3 py-2 font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50">Phân công đội</button>
            </div>
            {!validLocation && <p className="mt-2 text-xs text-amber-700">Thiếu tọa độ hợp lệ để tìm đội cứu hộ gần nhất.</p>}
          </article>;
        })}
    </div>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
      <div className="flex items-center gap-2">
        <button type="button" disabled={page === 0 || query.isFetching} onClick={() => setPage(value => value - 1)} className="rounded border px-2 py-1 disabled:opacity-40">Trước</button>
        <span>Trang {page + 1}/{Math.max(page + 1, query.data?.totalPages ?? 1)}</span>
        <button type="button" disabled={query.isFetching || query.isError || !query.data || query.data.last} onClick={() => setPage(value => value + 1)} className="rounded border px-2 py-1 disabled:opacity-40">Sau</button>
      </div>
      <Link to="/admin/reports" className="font-semibold text-teal-700 hover:underline">Quản lý yêu cầu</Link>
    </div>
    <RescueDetailModal open={detail !== null} rescue={detail} onClose={() => setDetail(null)} onAssign={detail && hasCoordinates(detail) && !query.isFetching && !query.isError ? row => { setDetail(null); setAssigning(row); } : undefined} />
    <AssignRescueModal open={assigning !== null} rescue={assigning} onClose={() => setAssigning(null)} onSuccess={onAssigned} />
  </section>;
}
