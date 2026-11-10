export type SourcePlatform = "FACEBOOK" | "ZALO" | "TIKTOK";

export type FeedStatus = "PENDING" | "APPROVED" | "REJECTED";

export type DispatchStatus = "NOT_REQUESTED" | "QUEUED" | "CREATED";

export type PublishState = "PENDING" | "SENT" | "NONE";

export type EmergencyLevel = "LOW" | "MEDIUM" | "HIGH";

export interface SocialRawFeedFilterRequest {
  sourcePlatform?: SourcePlatform;
  status?: FeedStatus;
  dispatchStatus?: DispatchStatus;
  publishState?: PublishState;
}

export interface SocialFeedExtractedData {
  externalId?: string;
  source?: string;
  groupId?: string;
  groupUrl?: string;
  postId?: string;
  content?: string;
  reporterPhone?: string;
  address?: string;
  incidentType?: string;
  emergencyLevel?: EmergencyLevel | string;
  confidence?: number;
  isEmergency?: boolean;
  latitude?: number | null;
  longitude?: number | null;
  collectedAt?: string;
  [key: string]: unknown;
}

export interface SocialRawFeed {
  id: string;
  sourcePlatform: SourcePlatform;
  postUrl: string;
  rawContent: string;
  extractedData?: SocialFeedExtractedData | null;
  status: FeedStatus;
  receivedAt: string;
  autoNextCheckAt?: string;
  approvalReason?: string | null;
  approvalMode?: "AUTO" | "MANUAL" | string | null;
  approvedAt?: string | null;
  dispatchStatus: DispatchStatus | string;
  rescueRequestId?: string | null;
  approvalEventId?: string | null;
  approvalPayload?: string | null;
  publishState?: "PENDING" | "SENT" | null;
  publishNextAt?: string | null;
  publishedAt?: string | null;
  lastPublishError?: string | null;
  createdAt?: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  isLast?: boolean;
}

export interface SocialApprovalPolicy {
  id: string;
  enabled: boolean;
  minConfidence: number;
  enabledSince?: string | null;
  version?: number;
}

export interface UpdateSocialApprovalPolicyRequest {
  enabled: boolean;
  minConfidence: number;
}

export interface UpdateSocialFeedRequest {
  content?: string;
  reporterPhone?: string;
  address?: string;
  latitude?: number | null;
  longitude?: number | null;
  emergencyLevel?: EmergencyLevel | string;
  incidentType?: string;
  isEmergency?: boolean;
}

