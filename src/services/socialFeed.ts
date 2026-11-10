import { get, patch, post } from "@/services/axiosClient";
import type { ApiResponse } from "@/types/response";
import type {
  PageResponse,
  SocialApprovalPolicy,
  SocialRawFeed,
  SocialRawFeedFilterRequest,
  UpdateSocialApprovalPolicyRequest,
  UpdateSocialFeedRequest,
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

export const getSocialApprovalPolicy = async (): Promise<SocialApprovalPolicy> => {
  const response = await get<ApiResponse<SocialApprovalPolicy>>(
    "/v1/social-feeds/approval-policy"
  );
  return response.data;
};

export const updateSocialApprovalPolicy = async (
  payload: UpdateSocialApprovalPolicyRequest
): Promise<SocialApprovalPolicy> => {
  const response = await patch<ApiResponse<SocialApprovalPolicy>>(
    "/v1/social-feeds/approval-policy",
    payload
  );
  return response.data;
};

export const approveSocialFeed = async (
  feedId: string
): Promise<SocialRawFeed> => {
  const response = await post<ApiResponse<SocialRawFeed>>(
    `/v1/social-feeds/${feedId}/approve`
  );
  return response.data;
};

export const rejectSocialFeed = async (
  feedId: string
): Promise<SocialRawFeed> => {
  const response = await post<ApiResponse<SocialRawFeed>>(
    `/v1/social-feeds/${feedId}/reject`
  );
  return response.data;
};

export const updateSocialFeed = async (
  feedId: string,
  payload: UpdateSocialFeedRequest
): Promise<SocialRawFeed> => {
  const response = await patch<ApiResponse<SocialRawFeed>>(
    `/v1/social-feeds/${feedId}`,
    payload
  );
  return response.data;
};


