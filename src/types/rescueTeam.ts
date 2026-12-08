export type TeamStatus = "READY" | "BUSY" | "OFFLINE" | "DISBANDED";

export type TeamApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface UpdateCampaignRequest {
  name: string;
  startDate: string;
  endDate?: string;
  clearEndDate?: boolean;
  status: "ACTIVE" | "CLOSED";
}

export interface CampaignResponse {
  id: string;
  code: string;
  name: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
}

export interface TeamSummaryResponse {
  id: string;
  code: string;
  teamName: string;
  imageUrl?: string | null;
  leaderName?: string;
  leaderPhone?: string;
  vehicles: string[];
  campaignName?: string;
  status?: TeamStatus;
  approvalStatus?: TeamApprovalStatus;
}

export interface TeamResponse {
  id: string;
  code: string;
  campaignId: string;
  campaignName?: string;
  status: TeamStatus;
  createdAt: string;
  vehicles: string[];
  teamName: string;
  imageUrl?: string | null;
  leaderId: string;
  leaderName?: string;
  leaderPhone?: string;
  approvalStatus: TeamApprovalStatus;
  requestedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  rejectionReason?: string;
}

export interface CreateTeamByAdminRequest {
  campaignId: string;
  teamName: string;
  leaderId: string;
  vehicles?: string[];
}

export interface UpdateTeamRequest {
  teamName?: string;
  vehicles?: string[];
}

export interface RejectTeamRequest {
  reason: string;
}

export interface TeamFilterParams {
  campaignId?: string;
  approvalStatus?: TeamApprovalStatus;
  status?: TeamStatus;
  keyword?: string;
  page?: number;
  size?: number;
}

export interface VehicleOption {
  label: string;
  value: string;
}

export const COMMON_RESCUE_VEHICLES: VehicleOption[] = [
  { label: "Ca nô", value: "CANOE" },
  { label: "Thuyền cứu sinh", value: "BOAT" },
  { label: "Xe bán tải", value: "PICKUP_TRUCK" },
  { label: "Xe tải", value: "TRUCK" },
  { label: "Xe cứu thương", value: "AMBULANCE" },
  { label: "Mô tô nước", value: "JET_SKI" },
];

export const teamStatusMeta: Record<
  TeamStatus,
  { label: string; tone: "success" | "warning" | "default" | "danger" }
> = {
  READY: { label: "Sẵn sàng", tone: "success" },
  BUSY: { label: "Đang nhiệm vụ", tone: "warning" },
  OFFLINE: { label: "Ngoại tuyến", tone: "default" },
  DISBANDED: { label: "Đã giải tán", tone: "danger" },
};

export const teamApprovalStatusMeta: Record<
  TeamApprovalStatus,
  { label: string; tone: "warning" | "success" | "danger" }
> = {
  PENDING: { label: "Chờ duyệt", tone: "warning" },
  APPROVED: { label: "Đã duyệt", tone: "success" },
  REJECTED: { label: "Từ chối", tone: "danger" },
};
