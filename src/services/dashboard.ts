import { get } from "@/services/axiosClient";
import type { ApiResponse, PageResponse } from "@/types/response";
import type { TeamSummaryResponse } from "@/types/rescueTeam";
import type { EmergencyLevel, MapPointDetailRes, SpringPageResponse } from "@/types/mapPoint";
import type { AssignmentResponse } from "@/types/assignment";

interface CountResponse {
  count: number;
}

export type StatisticsPeriod = "DAY" | "WEEK" | "MONTH" | "YEAR";
export interface RescueStatisticsResponse {
  fromDate: string;
  toDate: string;
  period: StatisticsPeriod;
  buckets: { periodStart: string; completed: number; safe: number; pending: number }[];
}

export async function getRescueStatistics(
  fromDate: string, toDate: string, period: StatisticsPeriod, signal?: AbortSignal,
): Promise<RescueStatisticsResponse> {
  const response = await get<ApiResponse<RescueStatisticsResponse>>(
    "/v1/sos-requests/statistics/chart", { params: { fromDate, toDate, period }, signal },
  );
  const data = response.data;
  if (!response.success || !Array.isArray(data?.buckets)
      || data.fromDate !== fromDate || data.toDate !== toDate || data.period !== period) {
    throw new Error("Dữ liệu thống kê trả về không hợp lệ.");
  }
  for (const bucket of data.buckets) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(bucket.periodStart)) throw new Error("Kỳ thống kê không hợp lệ.");
    readCount(bucket.completed);
    readCount(bucket.safe);
    readCount(bucket.pending);
  }
  return data;
}

export interface OngoingAssignmentResponse {
  assignmentId: string;
  requestId: string;
  requestCode: string;
  campaignTeamId: string | null;
  teamName: string | null;
  status: "ASSIGNED" | "ACCEPTED";
  updatedAt: string | null;
}

export async function getOngoingAssignments(page: number, size = 10, signal?: AbortSignal): Promise<PageResponse<OngoingAssignmentResponse>> {
  const response = await get<ApiResponse<PageResponse<OngoingAssignmentResponse>>>(
    "/v1/assignments/ongoing", { params: { page, size }, signal },
  );
  if (!response.success || !Array.isArray(response.data?.content)) {
    throw new Error("Không tải được nhiệm vụ đang thực hiện.");
  }
  return response.data;
}

function readCount(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new Error("Số liệu thống kê trả về không hợp lệ.");
  }
  return value;
}

async function getRescueCount(metric: "waiting" | "processing" | "completed", signal?: AbortSignal): Promise<number> {
  const response = await get<ApiResponse<CountResponse>>(
    `/v1/sos-requests/statistics/${metric}`,
    { signal },
  );
  if (!response.success) throw new Error("Không thể tải số liệu cứu hộ.");
  return readCount(response.data?.count);
}

export const getCompletedTodayRescueCount = (signal?: AbortSignal) => getRescueCount("completed", signal);
export const getWaitingRescueCount = (signal?: AbortSignal) => getRescueCount("waiting", signal);
export const getProcessingRescueCount = (signal?: AbortSignal) => getRescueCount("processing", signal);

export async function getReadyTeamCount(signal?: AbortSignal): Promise<number> {
  // Use the existing teams endpoint, but do not turn failures into a zero count
  // as the list screen's getTeams fallback does. Read totalElements, not content.length.
  const response = await get<ApiResponse<PageResponse<TeamSummaryResponse>>>(
    "/v1/campaign-teams",
    { params: { status: "READY", approvalStatus: "APPROVED", page: 0, size: 1 }, signal },
  );
  if (!response.success) throw new Error("Không thể tải số đội sẵn sàng.");
  return readCount(response.data?.totalElements);
}


export async function getDashboardWaitingRequests(page: number, emergencyLevel?: EmergencyLevel, signal?: AbortSignal) {
  const response = await get<ApiResponse<SpringPageResponse<MapPointDetailRes>>>(
    "/v1/map-points/rescue-requests-pending",
    { params: { page, size: 10, sort: "createdAt,asc", emergencyLevel }, signal },
  );
  if (!response.success || !Array.isArray(response.data?.content)) {
    throw new Error("Không tải được danh sách yêu cầu.");
  }
  const pending = response.data.content.filter(
    (item): item is Extract<MapPointDetailRes, { pointType: "SOS" }> =>
      item.pointType === "SOS" && item.detail?.status === "PENDING",
  );
  // The pending endpoint includes assigned-but-not-accepted requests.
  // Only inspect this page (at most 10 requests); never download the whole backlog.
  const checked = await Promise.all(pending.map(async item => {
    const assignments = await get<ApiResponse<AssignmentResponse[]>>(
      `/v1/assignments/${item.id}`, { signal },
    );
    if (!assignments.success || !Array.isArray(assignments.data)) {
      throw new Error("Không xác minh được phân công. Vui lòng thử lại.");
    }
    const active = assignments.data.some(assignment =>
      assignment.status === "ASSIGNED" || assignment.status === "ACCEPTED",
    );
    return active ? null : item;
  }));
  return {
    content: checked.filter(item => item !== null),
    // Pagination describes source PENDING pages, not the filtered waiting queue.
    totalPages: response.data.totalPages,
    last: response.data.last,
  };
}
