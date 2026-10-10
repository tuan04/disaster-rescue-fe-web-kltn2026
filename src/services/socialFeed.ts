import { get } from "@/services/axiosClient";
import type { ApiResponse } from "@/types/response";
import type {
  PageResponse,
  SocialRawFeed,
  SocialRawFeedFilterRequest,
} from "@/types/socialFeed";

export const getSocialFeedsPage = async (
  filter: SocialRawFeedFilterRequest = {},
  page = 0,
  size = 10
): Promise<PageResponse<SocialRawFeed>> => {
  const params: Record<string, unknown> = {
    page,
    size,
  };

  if (filter.sourcePlatform) {
    params.sourcePlatform = filter.sourcePlatform;
  }
  if (filter.status) {
    params.status = filter.status;
  }
  if (filter.dispatchStatus) {
    params.dispatchStatus = filter.dispatchStatus;
  }
  if (filter.publishState) {
    params.publishState = filter.publishState;
  }

  const response = await get<ApiResponse<PageResponse<SocialRawFeed>>>(
    "/v1/social-feeds",
    { params }
  );

  return response.data;
};
