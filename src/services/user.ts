import { get, patch } from "@/services/axiosClient";
import type { SpringPageResponse } from "@/types/mapPoint";
import type { ApiResponse } from "@/types/response";
import type {
  UserFilterRequest,
  UserIDAndNameResponse,
  UserListResponse,
} from "@/types/user";

export const getUserNames = async (): Promise<UserIDAndNameResponse[]> => {
  const response = await get<ApiResponse<UserIDAndNameResponse[]>>("/v1/users/names");
  return response.data;
};

export const getAllUsersPage = async (
  filter: UserFilterRequest = {},
  page = 0,
  size = 10
): Promise<SpringPageResponse<UserListResponse>> => {
  const params: Record<string, any> = {
    page,
    size,
  };

  if (filter.keyword && filter.keyword.trim().length > 0) {
    params.keyword = filter.keyword.trim();
  }
  if (filter.role) {
    params.role = filter.role;
  }
  if (filter.currentRoleInTeam) {
    params.currentRoleInTeam = filter.currentRoleInTeam;
  }
  if (filter.teamId) {
    params.teamId = filter.teamId;
  }
  if (filter.verifiedStatus) {
    params.verifiedStatus = filter.verifiedStatus;
  }
  if (filter.isValidated !== undefined) {
    params.isValidated = filter.isValidated;
  }

  const response = await get<ApiResponse<SpringPageResponse<UserListResponse>>>(
    "/v1/users",
    { params }
  );
  return response.data;
};

export const upgradeToRescuerAccept = async (id: string): Promise<boolean> => {
  const response = await patch<ApiResponse<boolean>>(`/v1/users/upgrade-rescuer-accept/${id}`);
  return response.data;
};

