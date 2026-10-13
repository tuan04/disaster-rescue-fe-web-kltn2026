export interface UserIDAndNameResponse {
  id: string;
  name: string;
}

export type UserSystemRole = "CITIZEN" | "EMPLOYEE";

export type RoleInTeam = "LEADER" | "RESCUER" | "ADMIN" | "COORDINATOR";

export type VerifiedStatus = "PENDING" | "VERIFIED" | "REJECTED";

export interface UserListResponse {
  id: string;
  phone: string;
  fullName: string;
  avatarUrl?: string | null;
  role: UserSystemRole;
  cccdNumber?: string | null;
  currentRoleInTeam?: RoleInTeam | null;
  teamId?: string | null;
  teamName?: string | null;
  verifiedStatus?: VerifiedStatus | null;
  isValidated: boolean;
  isDeleted: boolean;
  createdAt: string;
}

export interface UserFilterRequest {
  keyword?: string;
  role?: UserSystemRole;
  currentRoleInTeam?: RoleInTeam;
  teamId?: string;
  verifiedStatus?: VerifiedStatus;
  isValidated?: boolean;
}

