import { get, patch, post } from "@/services/axiosClient";
import type { ApiResponse, PageResponse } from "@/types/response";
import type { TeamLocation } from "@/types/teamLocation";
import type {
  CampaignResponse,
  UpdateCampaignRequest,
  CreateTeamByAdminRequest,
  TeamFilterParams,
  TeamResponse,
  TeamSummaryResponse,
  UpdateTeamRequest,
} from "@/types/rescueTeam";

export const getActiveTeamLocations = async (): Promise<TeamLocation[]> => {
  const response = await get<ApiResponse<TeamLocation[]>>(
    "/v1/campaign-teams/locations-active",
  );
  return response?.data ?? [];
};

export const getTeams = async (
  filterParams: TeamFilterParams = {},
): Promise<PageResponse<TeamSummaryResponse>> => {
  const params: Record<string, any> = {
    page: filterParams.page ?? 0,
    size: filterParams.size ?? 10,
  };

  if (filterParams.campaignId) {
    params.campaignId = filterParams.campaignId;
  }
  if (filterParams.approvalStatus) {
    params.approvalStatus = filterParams.approvalStatus;
  }
  if (filterParams.status) {
    params.status = filterParams.status;
  }
  if (filterParams.keyword?.trim()) {
    params.keyword = filterParams.keyword.trim();
  }

  try {
    const response = await get<ApiResponse<PageResponse<TeamSummaryResponse>>>(
      "/v1/campaign-teams",
      { params },
    );
    console.log("response", response);
    if (response?.data?.content) {
      return response.data;
    }
    // Fallback if data is array directly
    if (Array.isArray(response?.data)) {
      return {
        content: response.data,
        page: 0,
        size: response.data.length,
        totalElements: response.data.length,
        totalPages: 1,
        isLast: true,
      };
    }
    return (
      response?.data ?? {
        content: [],
        page: 0,
        size: 10,
        totalElements: 0,
        totalPages: 1,
        isLast: true,
      }
    );
  } catch (error) {
    console.error("Error fetching teams:", error);
    return {
      content: [],
      page: 0,
      size: 10,
      totalElements: 0,
      totalPages: 1,
      isLast: true,
    };
  }
};

export const getTeamById = async (id: string): Promise<TeamResponse> => {
  const response = await get<ApiResponse<TeamResponse>>(
    `/v1/campaign-teams/${id}`,
  );
  return response.data;
};

export const createTeamByAdmin = async (
  data: CreateTeamByAdminRequest,
): Promise<TeamResponse> => {
  const response = await post<ApiResponse<TeamResponse>>(
    "/v1/campaign-teams/admin",
    data,
  );
  return response.data;
};

export const approveTeam = async (id: string): Promise<TeamResponse> => {
  const response = await post<ApiResponse<TeamResponse>>(
    `/v1/campaign-teams/${id}/approve`,
  );
  return response.data;
};

export const rejectTeam = async (
  id: string,
  reason: string,
): Promise<TeamResponse> => {
  const response = await post<ApiResponse<TeamResponse>>(
    `/v1/campaign-teams/${id}/reject`,
    { reason },
  );
  return response.data;
};

export const disbandTeam = async (id: string): Promise<TeamResponse> => {
  const response = await post<ApiResponse<TeamResponse>>(
    `/v1/campaign-teams/${id}/disband`,
  );
  return response.data;
};

export const updateCampaignTeam = async (
  id: string,
  data: UpdateTeamRequest,
): Promise<TeamResponse> => {
  const response = await patch<ApiResponse<TeamResponse>>(
    `/v1/campaign-teams/${id}`,
    data,
  );
  return response.data;
};

export const getActiveCampaigns = async (): Promise<CampaignResponse[]> => {
  try {
    const response = await get<ApiResponse<CampaignResponse[]>>(
      "/v1/campaigns/active",
    );
    if (Array.isArray(response)) {
      return response;
    }
    return response?.data ?? [];
  } catch (error) {
    console.error("Error fetching active campaigns:", error);
    return [];
  }
};

export const createCampaign = async (request: { name: string; startDate: string }): Promise<CampaignResponse> => {
  const response = await post<ApiResponse<CampaignResponse>>("/v1/campaigns", request);
  if (!response.success || !response.data?.id) throw new Error(response.message || "Không thể tạo chiến dịch");
  return response.data;
};

export const getCampaigns = async (keyword: string, page: number, size: number, signal?: AbortSignal): Promise<PageResponse<CampaignResponse>> => {
  const response = await get<ApiResponse<PageResponse<CampaignResponse>>>("/v1/campaigns", {
    params: { keyword: keyword.trim() || undefined, page, size }, signal,
  });
  if (!response.success || !Array.isArray(response.data?.content)) {
    throw new Error(response.message || "Không tải được danh sách chiến dịch");
  }
  return response.data;
};

export const updateCampaign = async (id: string, request: UpdateCampaignRequest): Promise<CampaignResponse> => {
  const response = await patch<ApiResponse<CampaignResponse>>(`/v1/campaigns/${id}`, request);
  if (!response.success || !response.data?.id) throw new Error(response.message || "Không thể cập nhật chiến dịch");
  return response.data;
};
