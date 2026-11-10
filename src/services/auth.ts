import axiosClient from '@/services/axiosClient';
import type { LoginRequest, LoginResponse } from '@/types/auth';
import type { ApiResponse } from '@/types/response';


export const loginApi = async (payload: LoginRequest) => {
  const response = await axiosClient.post<ApiResponse<LoginResponse>>('/v1/auth/login', payload, {
    headers: {
      'X-Client-Type': 'WEB',
    },
  });

  return response.data.data;
};



let pendingRefresh: Promise<LoginResponse> | null = null;

export const refreshToken = (): Promise<LoginResponse> => {
  if (!pendingRefresh) {
    pendingRefresh = axiosClient.post<ApiResponse<LoginResponse>>('/v1/auth/refresh-token')
      .then((response) => response.data.data)
      .finally(() => {
        pendingRefresh = null;
      });
  }
  return pendingRefresh;
};

export const logoutApi = async () => {
  const response = await axiosClient.post<ApiResponse<null>>('/v1/auth/logout');
  return response.data;
};
