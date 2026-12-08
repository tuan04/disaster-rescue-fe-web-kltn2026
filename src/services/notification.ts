import { del, get, patch } from "@/services/axiosClient";
import type { SpringPageResponse } from "@/types/mapPoint";
import type { NotificationResponse } from "@/types/notification";
import type { ApiResponse } from "@/types/response";

export const getNotifications = async (
  page = 0,
  size = 10,
): Promise<SpringPageResponse<NotificationResponse>> => {
  const response = await get<ApiResponse<SpringPageResponse<NotificationResponse>>>(
    "/v1/notifications",
    { params: { page, size } },
  );
  return (
    response.data ?? {
      content: [],
      page: 0,
      size,
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true,
    }
  );
};

export const markNotificationAsRead = async (id: string): Promise<void> => {
  await patch<ApiResponse<void>>(`/v1/notifications/${id}/read`);
};

export const markAllNotificationsAsRead = async (): Promise<void> => {
  await patch<ApiResponse<void>>("/v1/notifications/read-all");
};

export const deleteNotification = async (id: string): Promise<void> => {
  await del<ApiResponse<void>>(`/v1/notifications/${id}`);
};

export const deleteAllNotifications = async (): Promise<void> => {
  await del<ApiResponse<void>>("/v1/notifications");
};
