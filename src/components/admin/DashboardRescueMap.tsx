import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { FiExternalLink, FiMapPin } from "react-icons/fi";
import RescueMap from "@/components/map/RescueMap";
import Button from "@/components/ui/common/Button";
import Section from "@/components/ui/common/Section";
import { getAllMapPoints } from "@/services/dispatch";
import { getActiveTeamLocations } from "@/services/campaignTeam";
import { useCoordinatorZones } from "@/hooks/useCoordinatorZones";

const filter = { pointTypes: ["SOS"] as "SOS"[], rescueStatuses: ["PENDING", "ACCEPTED"] as ("PENDING" | "ACCEPTED")[] };
const validCoordinates = (point: { latitude: number; longitude: number }) =>
  Number.isFinite(point.latitude) && Number.isFinite(point.longitude)
  && Math.abs(point.latitude) <= 90 && Math.abs(point.longitude) <= 180;

export default function DashboardRescueMap() {
  const navigate = useNavigate();
  const { zones, myLocationIds, myBounds } = useCoordinatorZones();
  const query = useQuery({ queryKey: ["mapPoints", filter], queryFn: () => getAllMapPoints(filter), refetchInterval: 10000, retry: false });
  const teams = useQuery({ queryKey: ["activeTeamLocations"], queryFn: getActiveTeamLocations, refetchInterval: 10000, retry: false });
  const points = (query.data ?? []).filter(validCoordinates);
  const locations = (teams.data ?? []).filter(validCoordinates);
  const first = points[0] ?? locations[0];
  return <Section padding="none" className="flex min-w-0 flex-col overflow-hidden" aria-labelledby="rescue-map-heading">
    <div className="flex flex-wrap items-center justify-between gap-2 p-4">
      <h2 id="rescue-map-heading" className="flex items-center gap-2 text-lg font-bold"><FiMapPin className="text-cyan-700" /> Bản đồ cứu hộ</h2>
      <Link to="/map" className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white hover:bg-primary/90">Xem chi tiết <FiExternalLink /></Link>
    </div>
    <p className="px-4 pb-3 text-xs text-slate-500">SOS đang chờ hoặc đã tiếp nhận · Bấm điểm SOS để mở trang bản đồ.</p>
    {query.isError && <p role="alert" className="mx-4 mb-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">Không cập nhật được điểm cứu hộ.{query.data && " Đang hiển thị dữ liệu cũ."} <Button variant="unstyled" onClick={() => { void query.refetch(); }} className="underline">Thử lại</Button></p>}
    {teams.isError && <p role="status" className="px-4 pb-2 text-xs text-amber-700">Không cập nhật được vị trí đội. <Button variant="unstyled" onClick={() => { void teams.refetch(); }} className="underline">Thử lại</Button></p>}
    <div className="relative isolate h-[410px] min-h-[370px] flex-1">
      {query.isPending ? <p role="status" className="p-10 text-center text-sm text-slate-500">Đang tải bản đồ cứu hộ…</p> : <RescueMap
        center={first ? [first.latitude, first.longitude] : [16.059432, 108.223547]}
        zoom={first ? 12 : 6}
        points={points}
        teamLocations={locations}
        zones={zones}
        highlightedZoneIds={myLocationIds}
        focusBounds={myBounds ? { bounds: myBounds, trigger: 1 } : null}
        onPointDetailRequest={id => navigate(`/map?pointId=${encodeURIComponent(id)}`)}
      />}
    </div>
    <p className="px-4 py-3 text-xs text-slate-500">{query.isSuccess && points.length === 0 ? "Không có điểm SOS đang hoạt động có tọa độ hợp lệ." : `${points.length} điểm SOS trên bản đồ`} · Vị trí đội cập nhật mỗi 10 giây.</p>
  </Section>;
}
