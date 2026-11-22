import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FiCheckCircle, FiClock, FiLayers, FiRefreshCw, FiUsers } from "react-icons/fi";
import { getOngoingAssignments } from "@/services/dashboard";

function updatedLabel(value: string | null, now: number) {
  if (!value) return "Chưa có thời gian cập nhật";
  // LocalDateTime from dispatch-service is interpreted in Vietnam time.
  const timestamp = Date.parse(/[zZ]$|[+-]\d{2}:?\d{2}$/.test(value) ? value : `${value}+07:00`);
  if (!Number.isFinite(timestamp)) return "Thời gian không hợp lệ";
  const minutes = Math.max(0, Math.floor((now - timestamp) / 60_000));
  if (minutes < 1) return "Vừa cập nhật";
  if (minutes < 60) return `${minutes} phút trước`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} giờ trước`;
  return `${Math.floor(minutes / 1440)} ngày trước`;
}

export default function DashboardOngoingAssignments() {
  const [page, setPage] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const query = useQuery({
    // Shares the dashboard prefix invalidated after a successful assignment.
    queryKey: ["dashboard", "ongoing-assignments", page],
    queryFn: ({ signal }) => getOngoingAssignments(page, 10, signal),
    staleTime: 15_000,
    retry: false,
  });
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const data = query.data;
  return <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_3px_14px_rgba(15,23,42,0.05)] sm:p-5" aria-labelledby="missions-heading">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2 id="missions-heading" className="flex items-center gap-2 text-lg font-bold"><FiLayers className="text-teal-700" /> Nhiệm vụ đang thực hiện</h2>
      <button type="button" disabled={query.isFetching} onClick={() => { void query.refetch(); }} className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-teal-700 hover:bg-teal-50 disabled:opacity-50"><FiRefreshCw className={query.isFetching ? "animate-spin" : ""} />Làm mới nhiệm vụ</button>
    </div>
    {query.isError && <div role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
      Không tải được nhiệm vụ.{data && " Bảng đang hiển thị dữ liệu cũ."}
      <button type="button" disabled={query.isFetching} onClick={() => { void query.refetch(); }} className="ml-2 font-semibold underline disabled:opacity-50">Thử lại</button>
    </div>}
    <div className="max-h-[440px] overflow-auto" aria-busy={query.isFetching}>
      <table className="w-full min-w-[620px] text-left text-sm">
        <caption className="sr-only">Mỗi dòng là một phân công cho một đội cứu hộ.</caption>
        <thead className="bg-slate-100 text-slate-600"><tr>{["Mã yêu cầu", "Đội phụ trách", "Trạng thái", "Cập nhật"].map(label => <th key={label} scope="col" className="px-4 py-3 font-semibold">{label}</th>)}</tr></thead>
        <tbody>
          {query.isPending ? <tr><td colSpan={4} className="px-4 py-10 text-center text-slate-500" role="status">Đang tải nhiệm vụ…</td></tr>
            : !query.isError && data?.content.length === 0 ? <tr><td colSpan={4} className="px-4 py-10 text-center text-slate-500">{page === 0 ? "Hiện không có nhiệm vụ đang thực hiện." : "Trang này không còn nhiệm vụ. Chọn trang trước để xem tiếp."}</td></tr>
            : data?.content.map(mission => {
              const assigned = mission.status === "ASSIGNED";
              const label = assigned ? "Đã phân công · Chờ tiếp nhận" : mission.status === "ACCEPTED" ? "Đã tiếp nhận" : mission.status;
              return <tr key={mission.assignmentId} className="border-b border-slate-100 last:border-0">
                <td className="px-4 py-4 font-bold" title={mission.requestCode}>#{mission.requestCode || "Chưa có mã"}</td>
                <td className="px-4 py-4"><span className="inline-flex items-center gap-2"><FiUsers className="shrink-0 text-teal-700" />{mission.teamName || "Chưa có tên đội"}</span></td>
                <td className="px-4 py-4"><span className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold ${assigned ? "bg-amber-50 text-amber-700" : "bg-teal-50 text-teal-700"}`}>{assigned ? <FiClock /> : <FiCheckCircle />}{label}</span></td>
                <td className="px-4 py-4 text-slate-500" title={mission.updatedAt ?? undefined}>{updatedLabel(mission.updatedAt, now)}</td>
              </tr>;
            })}
        </tbody>
      </table>
    </div>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
      <span aria-live="polite">{data ? `${data.totalElements} phân công · Một yêu cầu có thể có nhiều đội` : "Mỗi dòng là một phân công cho một đội"}</span>
      <div className="flex items-center gap-3">
        <button type="button" disabled={page === 0 || query.isFetching} onClick={() => setPage(value => value - 1)} className="rounded border border-slate-200 px-3 py-1.5 disabled:opacity-40">Trước</button>
        <span>Trang {page + 1}/{Math.max(page + 1, data?.totalPages ?? 1)}</span>
        <button type="button" disabled={query.isFetching || query.isError || !data || data.isLast || page + 1 >= data.totalPages} onClick={() => setPage(value => value + 1)} className="rounded border border-slate-200 px-3 py-1.5 disabled:opacity-40">Sau</button>
      </div>
    </div>
  </section>;
}
