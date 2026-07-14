import type { UserRole } from './auth';

export interface UserCredentialRequest {
  username: string;
  password: string;
  role: UserRole;
  employeeId: number | null;
}

export interface UserUpdateRequest {
  username: string;
  password?: string;
  role: UserRole;
}

export interface UserResponse {
  id: number;
  username: string;
  role: UserRole;
  employeeId: number | null;
  employeeName: string | null;
}
