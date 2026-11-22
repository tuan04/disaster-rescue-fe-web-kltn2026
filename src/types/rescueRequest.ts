import type { EmergencyLevel, RequestSource, RequestStatus } from "./mapPoint";

export type RescueStatus = RequestStatus | "HIDDEN" | "SAFE";

export interface RescueRequestListResponse {
  id: string;
  code: string;
  reporterId?: string | null;
  reporterPhone?: string | null;
  content: string;
  emergencyLevel: EmergencyLevel;
  status: RescueStatus;
  source: RequestSource;
  locationId?: string | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  createdAt: string;
  modifiedAt?: string | null;
  completeAt?: string | null;
  aiEvaluation?: string | null;
}

export interface RescueRequestFilterRequest {
  emergencyLevel?: EmergencyLevel;
  status?: RescueStatus;
  source?: RequestSource;
  locationId?: string;
  keyword?: string;
}
