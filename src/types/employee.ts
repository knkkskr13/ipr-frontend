// Mirrors com.nic.ipr.dto.request.EmployeeRequest
export interface EmployeeRequest {
  name: string;
  email: string;
  service: string;
  lengthOfService: string;
  presentPostHeld: string;
  placeOfPosting: string;
  officeId: number;
}

// Mirrors com.nic.ipr.dto.response.EmployeeResponse
export interface EmployeeResponse {
  id: number;
  name: string;
  email: string;
  service: string;
  departmentName: string;
  lengthOfService: string;
  presentPostHeld: string;
  placeOfPosting: string;
  officeId: number;
  officeName: string;
}

// Mirrors com.nic.ipr.dto.response.HodResponse
export interface HodResponse {
  id: number;
  name: string;
  email: string;
  departmentId: number;
  departmentName: string;
}
