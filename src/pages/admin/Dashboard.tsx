import { useId, useMemo, useState } from "react";
import { FiActivity, FiCalendar, FiCheckCircle, FiClipboard, FiInfo, FiUsers } from "react-icons/fi";
import DashboardRescueMap from "@/components/admin/DashboardRescueMap";
import DashboardPendingRequests from "@/components/admin/DashboardPendingRequests";
import DashboardOngoingAssignments from "@/components/admin/DashboardOngoingAssignments";
import { useQueries, useQuery } from "@tanstack/react-query";
import { getWaitingRescueCount, getProcessingRescueCount, getReadyTeamCount, getRescueStatistics, type StatisticsPeriod } from "@/services/dashboard";

type Period = "day" | "week" | "month" | "year";
type Bucket = { key: string; label: string; COMPLETED: number; SAFE: number; PENDING: number };

const SERIES = [
  { key: "COMPLETED", label: "Đã cứu hộ", color: "#009b83" },
  { key: "SAFE", label: "Báo an toàn", color: "#237bff" },
  { key: "PENDING", label: "Chưa cứu hộ", color: "#ffbc23" },
] as const;
const PERIODS: { value: Period; label: string }[] = [
  { value: "day", label: "Ngày" }, { value: "week", label: "Tuần" },
  { value: "month", label: "Tháng" }, { value: "year", label: "Năm" },
];
const panel = "rounded-2xl border border-slate-200/80 bg-white shadow-[0_3px_14px_rgba(15,23,42,0.05)]";
const primaryButton = "inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-40";

function dateLabel(value: string) {
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}
function todayInVietnam() {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const part = (type: string) => parts.find(item => item.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function periodLabel(value: string, period: Period) {
  if (period === "year") return value.slice(0, 4);
  if (period === "month") return `${value.slice(5, 7)}/${value.slice(0, 4)}`;
  return `${period === "week" ? "Tuần " : ""}${dateLabel(value)}`;
}

function RescueStatistics() {
  const [period, setPeriod] = useState<Period>("day");
  const today = todayInVietnam();
  const [start, setStart] = useState(() => {
    const date = new Date(`${today}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - 6);
    return date.toISOString().slice(0, 10);
  });
  const [end, setEnd] = useState(today);
  const chartId = useId();
  const invalid = !start || !end || start > end || start < "0001-01-01" || end > "9998-12-31";
  const query = useQuery({
    queryKey: ["dashboard", "rescue-statistics", start, end, period],
    queryFn: ({ signal }) => getRescueStatistics(start, end, period.toUpperCase() as StatisticsPeriod, signal),
    enabled: !invalid,
    staleTime: 15_000,
    retry: false,
  });
  const buckets: Bucket[] = useMemo(() => (query.data?.buckets ?? []).map(bucket => ({
    key: bucket.periodStart, label: periodLabel(bucket.periodStart, period),
    COMPLETED: bucket.completed, SAFE: bucket.safe, PENDING: bucket.pending,
  })), [query.data, period]);
  const maxValue = buckets.reduce((max, bucket) => Math.max(max, ...SERIES.map(series => bucket[series.key])), 0);
  const step = Math.max(1, Math.ceil((maxValue + 1) / 5));
  const ceiling = step * 5;
  const width = Math.max(840, buckets.length * 112 + 80);
  const groupWidth = (width - 84) / Math.max(1, buckets.length);
  const barWidth = Math.min(35, groupWidth / 4.2);

  const total = buckets.reduce((sum, bucket) => sum + bucket.COMPLETED + bucket.SAFE + bucket.PENDING, 0);
  return <section className={`${panel} p-5 sm:p-7`} aria-labelledby="rescue-statistics-heading">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 id="rescue-statistics-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">Thống kê ca cứu hộ</h2><p className="mt-1.5 text-sm text-slate-500">Theo ngày gửi yêu cầu · Số liệu tổng hợp từ hệ thống</p></div>
      <span className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800"><FiInfo /> Dữ liệu từ API</span>
    </div>
    <div className="my-7 flex flex-wrap items-center gap-4">
      <div className="inline-flex rounded-xl border border-slate-200 p-1" role="group" aria-label="Gộp số liệu theo kỳ">
        {PERIODS.map(item => <button key={item.value} type="button" aria-pressed={period === item.value} onClick={() => setPeriod(item.value)} className={`rounded-lg px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-teal-600 ${period === item.value ? "bg-teal-700 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"}`}>{item.label}</button>)}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600"><FiCalendar className="hidden sm:block" size={20} />
        <label className="flex items-center gap-2">Từ<input aria-label="Từ ngày" type="date" min="0001-01-01" max="9998-12-31" value={start} onChange={event => setStart(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-slate-800 [color-scheme:light]" /></label>
        <label className="flex items-center gap-2">Đến<input aria-label="Đến ngày" type="date" min="0001-01-01" max="9998-12-31" value={end} onChange={event => setEnd(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-slate-800 [color-scheme:light]" /></label>
      </div>
    </div>
    {invalid ? <p role="alert" className="rounded-xl bg-red-50 p-5 text-sm text-red-700">Chọn đủ ngày hợp lệ (năm 1–9998); ngày bắt đầu không sau ngày kết thúc.</p>
      : query.isPending ? <p role="status" className="rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-500">Đang tải thống kê…</p>
      : query.isError ? <div role="alert" className="rounded-xl bg-red-50 p-5 text-sm text-red-700">Không tải được thống kê. Kiểm tra API hoặc thử khoảng ngày ngắn hơn (tối đa 400 kỳ). <button type="button" disabled={query.isFetching} onClick={() => { void query.refetch(); }} className="font-semibold underline disabled:opacity-50">Thử lại</button></div>
      : <>
      <div className="mb-4 flex justify-end"><button type="button" disabled={query.isFetching} onClick={() => { void query.refetch(); }} className="text-sm font-semibold text-teal-700 disabled:opacity-50">{query.isFetching ? "Đang cập nhật…" : "Làm mới biểu đồ"}</button></div>
      <div className="flex justify-between text-xs text-slate-500"><span>Số ca</span><span aria-live="polite">{total} ca trong 3 nhóm · {buckets.length} kỳ</span></div>
      {total === 0 && <p role="status" className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-500">Không có ca thuộc ba nhóm thống kê trong khoảng thời gian đã chọn.</p>}
      <div className="mt-2 overflow-x-auto" tabIndex={0} aria-label="Biểu đồ cột, cuộn ngang để xem thêm kỳ">
        <svg viewBox={`0 0 ${width} 370`} style={{ minWidth: width }} className="w-full" role="img" aria-labelledby={`${chartId}-title ${chartId}-description`}>
          <title id={`${chartId}-title`}>{`Số ca cứu hộ theo ${PERIODS.find(item => item.value === period)?.label.toLowerCase()}`}</title>
          <desc id={`${chartId}-description`}>Mỗi kỳ gồm ba cột độc lập: COMPLETED, SAFE, PENDING. Số liệu chi tiết ở bảng bên dưới.</desc>
          {Array.from({ length: 6 }, (_, index) => { const y = 310 - index * 54; return <g key={index}><line x1="48" x2={width - 16} y1={y} y2={y} stroke="#dce4ed" /><text x="36" y={y + 5} textAnchor="end" fontSize="13" fill="#64748b">{index * step}</text></g>; })}
          {buckets.map((bucket, index) => { const center = 48 + groupWidth * (index + 0.5); return <g key={bucket.key}>
            {SERIES.map((series, seriesIndex) => { const value = bucket[series.key]; const height = value / ceiling * 270; const x = center + (seriesIndex - 1) * (barWidth + 3) - barWidth / 2;
              return <g key={series.key}><rect x={x} y={310 - height} width={barWidth} height={height} rx="3" fill={series.color}><title>{`${bucket.label}: ${series.label} (${series.key}) — ${value} ca`}</title></rect><text x={x + barWidth / 2} y={300 - height} textAnchor="middle" fontSize="14" fontWeight="700" fill="#0f172a">{value}</text></g>;
            })}<text x={center} y="340" textAnchor="middle" fontSize="13" fill="#334155">{bucket.label}</text>
          </g>; })}
        </svg>
      </div>
      <div className="mt-1 flex flex-wrap justify-center gap-x-7 gap-y-3 text-sm">{SERIES.map(series => <span key={series.key} className="inline-flex items-center gap-2"><span className="h-3.5 w-3.5 rounded" style={{ background: series.color }} />{series.label} <span className="text-xs text-slate-500">· {series.key}</span></span>)}</div>
      <details className="mt-6 border-t border-slate-100 pt-4 text-sm text-slate-600"><summary className="cursor-pointer font-medium">Xem bảng số liệu và cách tính</summary>
        <p className="my-3 text-xs leading-5">Các cột hiển thị số liệu do backend trả về theo ngày gửi yêu cầu. Tuần bắt đầu vào thứ Hai; kỳ đầu/cuối chỉ tính trong khoảng ngày đã chọn. Frontend không tính lại trạng thái hoặc phân loại ca.</p>
        <div className="max-h-72 overflow-auto"><table className="w-full text-left"><caption className="sr-only">Số ca theo kỳ và trạng thái</caption><thead><tr><th className="p-2">Kỳ</th>{SERIES.map(series => <th key={series.key} className="p-2">{series.key}</th>)}</tr></thead><tbody>{buckets.map(bucket => <tr key={bucket.key} className="border-t border-slate-100"><th className="p-2 font-normal">{bucket.label}</th>{SERIES.map(series => <td key={series.key} className="p-2">{bucket[series.key]}</td>)}</tr>)}</tbody></table></div>
      </details>
    </>}
  </section>;
}

export default function Dashboard() {
  const countQueries = useQueries({
    queries: [
      { queryKey: ["dashboard", "waiting"], queryFn: ({ signal }: { signal: AbortSignal }) => getWaitingRescueCount(signal) },
      { queryKey: ["dashboard", "processing"], queryFn: ({ signal }: { signal: AbortSignal }) => getProcessingRescueCount(signal) },
      { queryKey: ["rescue-teams", "dashboard-ready-count"], queryFn: ({ signal }: { signal: AbortSignal }) => getReadyTeamCount(signal) },
    ].map(query => ({ ...query, staleTime: 30_000, retry: false })),
  });

  const stats = [
    { label: "Chờ tiếp nhận", value: countQueries[0].data, icon: FiClipboard },
    { label: "Đang xử lý", value: countQueries[1].data, icon: FiActivity },
    { label: "Đội sẵn sàng", value: countQueries[2].data, icon: FiUsers },
    { label: "Ca hôm nay đã hoàn thành", value: 3, icon: FiCheckCircle },
  ];
  return <div className="-m-5 space-y-6 rounded-lg bg-[#f3f7fb] p-4 text-slate-900 sm:p-6">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Trung tâm điều phối</h1><div className="mt-2 flex flex-wrap items-center gap-3"><p className="text-sm text-slate-500">Theo dõi yêu cầu và điều phối đội cứu hộ</p></div></div>
      <button type="button" className={primaryButton} disabled={countQueries.some(query => query.isFetching)} onClick={() => { countQueries.forEach(query => { void query.refetch(); }); }}>Làm mới số liệu</button>
    </header>
    <p className="text-xs text-slate-500">Ba ô đầu, yêu cầu cần xử lý và nhiệm vụ đang thực hiện lấy dữ liệu thực tế. Biểu đồ lấy số liệu từ API. Bản đồ lấy vị trí thực tế từ API; ô hoàn thành vẫn dùng dữ liệu minh họa.</p>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat, index) => {
        const query = countQueries[index];
        return <article key={stat.label} className={`${panel} flex items-center gap-4 p-5`} aria-busy={query?.isFetching ?? false}>
          <span className="rounded-2xl bg-teal-50 p-3.5 text-teal-700"><stat.icon size={29} /></span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-600">{stat.label}</p>
            <p className="mt-1 text-3xl font-bold tabular-nums" aria-live="polite">{stat.value === undefined ? "—" : String(stat.value).padStart(2, "0")}</p>
            {query?.isError ? <div role="status" className="mt-1 text-xs text-red-600">
              {stat.value === undefined ? "Không tải được số liệu." : "Cập nhật thất bại · Đang hiển thị số liệu cũ."}
              <button type="button" disabled={query.isFetching} onClick={() => { void query.refetch(); }} className="ml-1 font-semibold underline disabled:opacity-50" aria-label={`Thử lại: ${stat.label}`}>Thử lại</button>
            </div> : <p className="mt-1 text-xs text-slate-500">{query ? (query.isFetching ? "Đang tải…" : "Dữ liệu thực tế") : "Dữ liệu minh họa"}</p>}
          </div>
        </article>;
      })}
    </div>
    <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
      <DashboardRescueMap />
      <DashboardPendingRequests total={countQueries[0].data} />
    </div>
    <DashboardOngoingAssignments />
    <RescueStatistics />

  </div>;
}
