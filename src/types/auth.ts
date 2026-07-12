// ---- Auth Request/Response Types ---- 

// Unified Login Request (Role is no longer sent from the frontend!)
export interface LoginRequest {
  username: string;
  password: string;
}

// Unified Login Response (The backend now tells us the role)
export interface LoginResponse {
  token: string;
  role: 'HOD' | 'EMPLOYEE';
  id?: number;            // HODs get this back
  name?: string;          // HODs get this back
  departmentId?: number;  // HODs get this back
}

// Decoded JWT payload shape
export interface DecodedToken {
  sub: string;
  role: 'HOD' | 'EMPLOYEE';
  iat: number;
  exp: number;
}

// ---- Current User Types ---- 

export interface HodMeResponse {
  hodId: number;
  username: string;
  name: string;
  email: string;
  role: 'HOD';
  departmentId: number;
  departmentName: string;
  
  userId?: number;
  employeeId?: number;
  department?: string;
  service?: string;
  lengthOfService?: string;
  presentPostHeld?: string;
  placeOfPosting?: string;
  officeId?: number;
  officeName?: string;
}

export interface EmployeeMeResponse {
  userId: number;
  username: string;
  role: 'EMPLOYEE';
  employeeId: number;
  name: string;
  email: string;
  department: string;
  service: string;
  lengthOfService: string;
  presentPostHeld: string;
  placeOfPosting: string;
  officeId: number;
  officeName: string;
}

// Unified type for the current user based on the database role
export type MeResponse = HodMeResponse | EmployeeMeResponse;
export type CurrentUser = MeResponse;