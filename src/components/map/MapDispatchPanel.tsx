import { useCallback, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { getAssignmentsByRequestId, getNearbyCampaignTeams, assignTeamsToRescueRequest } from "@/services/assignment";
import { getMapPointDetail } from "@/services/dispatch";
import type { MapPointDetailRes } from "@/types/mapPoint";
import type { TeamLocation } from "@/types/teamLocation";
import { emergencyLevelLabel, rescueStatusLabel } from "@/contants/mapPointLables";
import Button from "@/components/ui/common/Button";
import FormField from "@/components/ui/common/FormField";
import Tag from "@/components/ui/common/Tag";

export type DispatchOverlay = {
  requestId: string;
  radius: number;
  teams: { id: string; leaderId: string; selected: boolean }[];
  toggleTeam: (id: string) => void;
  locked: boolean;
};
type SosPoint = Extract<MapPointDetailRes, { pointType: "SOS" }>;
const active = (status: string) => status === "ASSIGNED" || status === "ACCEPTED";

export default function MapDispatchPanel({ point, locations, onClose, onOverlayChange }: {
  point: SosPoint;
  locations: TeamLocation[];
  onClose: () => void;
  onOverlayChange: (overlay: DispatchOverlay | null) => void;
}) {
  const client = useQueryClient();
  const [radius, setRadius] = useState(10000);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const assignments = useQuery({
    queryKey: ["rescue-assignments", point.id],
    queryFn: () => getAssignmentsByRequestId(point.id),
    staleTime: 0, refetchInterval: 10000, retry: false,
  });
  const assigned = assignments.data?.filter(item => active(item.status)) ?? [];
  const validLocation = Number.isFinite(point.latitude) && Number.isFinite(point.longitude)
    && Math.abs(point.latitude) <= 90 && Math.abs(point.longitude) <= 180
    && !(point.latitude === 0 && point.longitude === 0);
  const canAssign = point.detail.status === "PENDING" && assignments.isSuccess
    && !assignments.isError && assigned.length === 0 && validLocation && !submitted;
  const nearby = useQuery({
    queryKey: ["map-dispatch-teams", point.id, radius],
    queryFn: () => getNearbyCampaignTeams(point.latitude, point.longitude, radius),
    enabled: searching && canAssign, staleTime: 0, retry: false,
  });
  const teams = useMemo(() => (nearby.data ?? []).filter(team =>
    team.status === "READY",
  ), [nearby.data]);
  const selectedTeams = teams.filter(team => selected.includes(team.id));
  const mutation = useMutation({
    mutationFn: async () => {
      if (!canAssign || !selectedTeams.length || !note.trim()) throw new Error("Chọn đội và nhập ghi chú điều phối.");
      const [currentPoint, currentAssignments, currentTeams] = await Promise.all([
        getMapPointDetail(point.id), getAssignmentsByRequestId(point.id),
        getNearbyCampaignTeams(point.latitude, point.longitude, radius),
      ]);
      if (currentPoint.pointType !== "SOS" || currentPoint.detail.status !== "PENDING"
        || currentAssignments.some(item => active(item.status))) {
        throw new Error("Yêu cầu đã thay đổi hoặc đã được phân công. Hãy làm mới thông tin.");
      }
      if (selectedTeams.some(team => !currentTeams.some(current => current.id === team.id
        && current.status === "READY"))) {
        throw new Error("Một đội đã thay đổi trạng thái hoặc ra ngoài phạm vi. Hãy tìm lại đội.");
      }
      return assignTeamsToRescueRequest(point.id, selectedTeams.map(team => {
        const current = currentTeams.find(item => item.id === team.id)!;
        return { campaignTeamId: current.id, teamName: current.teamName, leaderPhone: current.leaderPhone || "", note: note.trim() };
      }));
    },
    onSuccess: () => {
      setSubmitted(true); setSelected([]);
      toast.success("Đã phân công đội. Đang chờ đội tiếp nhận.");
      for (const key of ["mapPoints", "map-points", "mapPointDetail", "activeTeamLocations", "dashboard", "rescue-teams", "rescue-assignments", "pending-rescue-requests", "admin-sos-requests", "map-dispatch-teams"]) {
        void client.invalidateQueries({ queryKey: [key] });
      }
    },
    onError: (error: Error) => {
      toast.error(error.message || "Không thể phân công đội.");
      void assignments.refetch();
      void nearby.refetch();
    },
  });
  const toggleTeam = useCallback((id: string) => {
    if (!canAssign || mutation.isPending || nearby.isFetching || nearby.isError) return;
    setSelected(previous => previous.includes(id) ? previous.filter(value => value !== id) : [...previous, id]);
  }, [canAssign, mutation.isPending, nearby.isFetching, nearby.isError]);
  useEffect(() => {
    onOverlayChange(searching && canAssign ? {
      requestId: point.id, radius,
      teams: teams.map(team => ({ id: team.id, leaderId: team.leaderId, selected: selected.includes(team.id) })),
      toggleTeam, locked: mutation.isPending || nearby.isFetching || nearby.isError,
    } : null);
    return () => onOverlayChange(null);
  }, [point.id, radius, searching, canAssign, teams, selected, toggleTeam, mutation.isPending, nearby.isFetching, nearby.isError, onOverlayChange]);
  return <aside aria-label="Điều phối cứu hộ" className="absolute bottom-3 left-3 z-[1000] max-h-[55vh] w-[calc(100%-1.5rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-xl sm:bottom-auto sm:top-16 sm:max-h-[calc(100%-5rem)] sm:w-[370px]">
    <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">Điều phối cứu hộ</h2><Button variant="unstyled" disabled={mutation.isPending} onClick={onClose} aria-label="Đóng điều phối" className="rounded px-2 py-1 text-xl disabled:opacity-40">×</Button></div>
    <p title={point.detail.code} className="text-sm font-bold">#{point.detail.code || "Chưa có mã"}</p>
    <div className="my-2 flex flex-wrap gap-2 text-xs"><Tag tone={point.detail.emergencyLevel === "HIGH" ? "danger" : point.detail.emergencyLevel === "MEDIUM" ? "warning" : "default"}>{emergencyLevelLabel[point.detail.emergencyLevel] ?? "Chưa đánh giá"}</Tag><Tag tone={assigned.length || submitted ? "info" : "warning"}>{assigned.length || submitted ? "Đã phân công" : rescueStatusLabel[point.detail.status]}</Tag></div>
    <p className="whitespace-pre-wrap break-words text-sm">{point.detail.content || "Chưa có mô tả"}</p>
    <p className="mt-2 text-sm text-slate-500">{point.address || "Chưa có địa chỉ"}</p>
    <p className="mt-1 text-xs text-slate-500">Gửi: {point.createdAt.replace("T", " ")}</p>
    {point.detail.reporterPhone && <a href={`tel:${point.detail.reporterPhone}`} className="my-2 inline-block text-sm font-semibold text-cyan-700">Gọi {point.detail.reporterPhone}</a>}
    {assignments.isPending && <p role="status" className="py-3 text-sm">Đang kiểm tra phân công…</p>}
    {assignments.isError && <p role="alert" className="py-3 text-sm text-red-700">Không kiểm tra được phân công. <Button variant="unstyled" onClick={() => { void assignments.refetch(); }} className="underline">Thử lại</Button></p>}
    {assigned.map(item => <p key={item.id} className="my-2 rounded-lg bg-cyan-50 p-2 text-sm">{item.assignedTeamName} · {item.status === "ASSIGNED" ? "Chờ tiếp nhận" : "Đã tiếp nhận"}</p>)}
    {!validLocation && <p className="my-2 text-sm text-amber-700">Yêu cầu chưa có tọa độ hợp lệ.</p>}
    {canAssign && <>
      <div className="my-3 flex items-center gap-2">
        <label htmlFor="dispatch-radius" className="shrink-0 text-sm font-medium text-slate-700">Bán kính</label>
        <FormField
          id="dispatch-radius"
          as="select"
          fieldSize="sm"
          disabled={mutation.isPending}
          value={radius}
          onChange={event => { setRadius(Number(event.target.value)); setSelected([]); }}
          containerClassName="flex-1"
          className="h-9 w-full rounded border border-slate-200 bg-white px-2.5 text-sm"
        >
          {[3000, 5000, 10000, 20000, 50000].map(value => <option key={value} value={value}>{value / 1000} km</option>)}
        </FormField>
        <Button variant="primary" className="h-9 shrink-0" disabled={mutation.isPending || nearby.isFetching} onClick={() => { setSearching(true); if (searching) void nearby.refetch(); }}>Tìm đội gần</Button>
      </div>
      {searching && <>
        <p className="mb-2 text-xs text-slate-500">Chọn đội bên dưới hoặc bấm điểm đội trên bản đồ. Bán kính theo đường thẳng, không phải tuyến di chuyển.</p>
        {nearby.isFetching ? <p role="status" className="py-3 text-sm">Đang tìm đội…</p> : nearby.isError ? <p role="alert" className="py-3 text-sm text-red-700">Không tải được đội. Bấm “Tìm đội gần” để thử lại.</p> : !teams.length ? <p className="py-3 text-sm text-slate-500">Không có đội sẵn sàng trong phạm vi. Thử mở rộng bán kính.</p> : teams.map(team => {
          const location = locations.find(item => item.leaderId === team.leaderId);
          return <label key={team.id} className={`mb-2 flex cursor-pointer gap-2 rounded-xl border p-3 ${selected.includes(team.id) ? "border-secondary bg-secondary/10" : "border-slate-200"}`}>
            <input type="checkbox" checked={selected.includes(team.id)} disabled={mutation.isPending} onChange={() => toggleTeam(team.id)} />
            <span className="min-w-0 text-sm"><strong>{team.teamName}</strong><span className="block text-xs text-slate-500">{team.totalParticipants ?? 0} thành viên · {team.vehicles?.join(", ") || "Chưa rõ phương tiện"}</span><span className="block text-xs text-slate-500">{team.leaderPhone || "Chưa có số điện thoại"}</span><span className="block text-xs text-slate-500">{location ? `Vị trí cập nhật: ${location.recordedAt?.replace("T", " ") || "Chưa rõ"}` : "Chưa có vị trí để hiển thị trên bản đồ"}</span></span>
          </label>;
        })}
        <label className="mt-3 block text-sm font-medium">Ghi chú điều phối<FormField as="textarea" disabled={mutation.isPending} maxLength={2000} value={note} onChange={event => setNote(event.target.value)} rows={3} className="mt-1 w-full rounded-lg border border-slate-200 p-2" /></label>
        <Button variant="primary" className="mt-3 w-full" disabled={!selectedTeams.length || !note.trim() || mutation.isPending || nearby.isFetching || nearby.isError} onClick={() => mutation.mutate()}>{mutation.isPending ? "Đang phân công…" : `Xác nhận phân công ${selectedTeams.length} đội`}</Button>
      </>}
    </>}
  </aside>;
}
