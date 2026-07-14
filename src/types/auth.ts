export type UserRole = 'ROLE_AUTHORITY' | 'ROLE_HOD' | 'ROLE_EMPLOYEE';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  username: string;
  role: UserRole;
  userId: number;
  employeeId: number | null;
  name: string;
}

export interface DecodedToken {
  sub: string;
  role: UserRole;
  userId: number;
  employeeId: number | null;
  iat: number;
  exp: number;
}

// After login, store this as the current user
export interface CurrentUser {
  token: string;
  username: string;
  role: UserRole;
  userId: number;
  employeeId: number | null;
  name: string;
}
