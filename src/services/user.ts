import { get, patch, post } from "@/services/axiosClient";
import type { SpringPageResponse } from "@/types/mapPoint";
import type { ApiResponse } from "@/types/response";
import type {
  AdminUserRequest,
  AdminUserResponse,
  SexEnum,
  UserFilterRequest,
  UserIDAndNameResponse,
  UserListResponse,
  UserProfileResponse,
} from "@/types/user";

export const getMyProfile = async (): Promise<UserProfileResponse> => {
  const response = await get<ApiResponse<UserProfileResponse>>("/v1/users/me");
  return response.data;
};

export interface UpdateMyProfilePayload {
  fullName?: string;
  sex?: SexEnum;
  birthDate?: string;
  avatar?: File | null;
}

export const updateMyProfile = async (
  payload: UpdateMyProfilePayload
): Promise<UserProfileResponse> => {
  const formData = new FormData();
  if (payload.fullName !== undefined) {
    formData.append("fullName", payload.fullName);
  }
  if (payload.sex !== undefined) {
    formData.append("sex", payload.sex);
  }
  if (payload.birthDate) {
    formData.append("birthDate", payload.birthDate);
  }
  if (payload.avatar) {
    formData.append("avatar", payload.avatar);
  }

  const response = await patch<ApiResponse<UserProfileResponse>>(
    "/v1/users/me",
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
  return response.data;
};

export interface ChangePasswordPayload {
  oldPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

export const changeMyPassword = async (
  payload: ChangePasswordPayload
): Promise<string> => {
  const response = await patch<ApiResponse<string>>(
    "/v1/users/me/password",
    payload
  );
  return response.data || response.message || "Đổi mật khẩu thành công";
};

export const uploadUserAvatar = async (
  file: File,
  userId?: string
): Promise<string> => {
  const formData = new FormData();
  formData.append("file", file);
  if (userId) {
    formData.append("userId", userId);
  }
  const response = await post<ApiResponse<string>>("/v1/users/avatar", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};

export const getUserNames = async (): Promise<UserIDAndNameResponse[]> => {
  const response = await get<ApiResponse<UserIDAndNameResponse[]>>("/v1/users/names");
  return response.data;
};

export const getAllUsersPage = async (
  filter: UserFilterRequest = {},
  page = 0,
  size = 10
): Promise<SpringPageResponse<UserListResponse>> => {
  const params: Record<string, string | number | boolean> = {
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

const buildAdminUserFormData = (
  request: AdminUserRequest,
  avatarFile: File
): FormData => {
  const formData = new FormData();
  formData.append(
    "data",
    new Blob([JSON.stringify(request)], { type: "application/json" })
  );
  formData.append("avatar", avatarFile);
  return formData;
};

export const createUserByAdmin = async (
  request: AdminUserRequest,
  avatarFile?: File | null
): Promise<AdminUserResponse> => {
  if (avatarFile) {
    const response = await post<ApiResponse<AdminUserResponse>>(
      "/v1/users",
      buildAdminUserFormData(request, avatarFile),
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  }

  const response = await post<ApiResponse<AdminUserResponse>>("/v1/users", request);
  return response.data;
};

export const updateUserByAdmin = async (
  userId: string,
  request: AdminUserRequest,
  avatarFile?: File | null
): Promise<AdminUserResponse> => {
  if (avatarFile) {
    const response = await patch<ApiResponse<AdminUserResponse>>(
      `/v1/users/${userId}`,
      buildAdminUserFormData(request, avatarFile),
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  }

  const response = await patch<ApiResponse<AdminUserResponse>>(
    `/v1/users/${userId}`,
    request
  );
  return response.data;
};
