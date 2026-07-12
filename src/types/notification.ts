// Mirrors com.nic.ipr.dto.request.IprNotificationRequest
export interface IprNotificationRequest {
  session: string;
  message: string;
  officeId: number;
  startDate: string; // yyyy-MM-dd
  endDate: string;   // yyyy-MM-dd
  active?: boolean;
}

// Mirrors com.nic.ipr.dto.response.IprNotificationResponse
export interface IprNotificationResponse {
  id: number;
  session: string;
  message: string;
  startDate: string;
  endDate: string;
  active: boolean;
  officeId: number;
  officeName: string;
  createdAt: string;
  updatedAt: string;
}

// Mirrors com.nic.ipr.dto.response.DepartmentResponse
export interface DepartmentResponse {
  id: number;
  name: string;
}

// Mirrors com.nic.ipr.dto.response.OfficeResponse
export interface OfficeResponse {
  id: number;
  name: string;
  departmentId: number;
  departmentName: string;
}

// Mirrors com.nic.ipr.dto.response.HodResponse
export interface HodResponse {
  id: number;
  name: string;
  email: string;
  departmentId: number;
  departmentName: string;
}
