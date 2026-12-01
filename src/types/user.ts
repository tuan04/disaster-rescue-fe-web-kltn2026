export interface UserIDAndNameResponse {
  id: string;
  code: string;
  name: string;
}

export type UserSystemRole = "CITIZEN" | "EMPLOYEE";

export type RoleInTeam = "LEADER" | "RESCUER" | "ADMIN" | "COORDINATOR";

export type VerifiedStatus = "PENDING" | "VERIFIED" | "REJECTED";

export interface UserListResponse {
  id: string;
  code: string;
  phone: string;
  fullName: string;
  avatarUrl?: string | null;
  role: UserSystemRole;
  cccdNumber?: string | null;
  address?: string | null;
  description?: string | null;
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

export type AccountRole =
  | "CITIZEN"
  | "RESCUER"
  | "LEADER"
  | "COORDINATOR"
  | "ADMIN";

export type SexEnum = "MALE" | "FEMALE" | "OTHER";

export interface AdminVolunteerProfileRequest {
  cccdNumber?: string | null;
  description?: string | null;
  address?: string | null;
  verifiedStatus: VerifiedStatus;
}

export interface AdminUserRequest {
  phone: string;
  fullName: string;
  password?: string;
  sex: SexEnum;
  avatarUrl?: string | null;
  birthDate?: string | null;
  role: AccountRole;
  deleted: boolean;
  validated: boolean;
  volunteerProfile?: AdminVolunteerProfileRequest | null;
}

export interface AdminUserResponse {
  id: string;
  code: string;
  phone: string;
  fullName: string;
  sex: SexEnum;
  avatarUrl?: string | null;
  birthDate?: string | null;
  role: AccountRole;
  deleted: boolean;
  validated: boolean;
  volunteerProfile?: AdminVolunteerProfileRequest | null;
  createdAt: string;
  modifiedAt?: string | null;
}

export interface VolunteerProfileResponse {
  cccdNumber?: string | null;
  teamId?: string | null;
  teamName?: string | null;
  description?: string | null;
  currentRoleInTeam?: RoleInTeam | null;
  verifiedStatus?: VerifiedStatus | null;
}

export interface UserProfileResponse {
  id: string;
  code?: string | null;
  fullName?: string | null;
  phone?: string | null;
  sex?: SexEnum | null;
  avatarUrl?: string | null;
  role?: UserSystemRole | null;
  birthDate?: string | null;
  volunteerProfile?: VolunteerProfileResponse | null;
}
