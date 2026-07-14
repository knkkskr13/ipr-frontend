export interface EmployeeRequest {
  name: string;
  email: string;
  service: string;
  lengthOfService: string;
  presentPostHeld: string;
  placeOfPosting: string;
  officeId: number;
}

export interface EmployeeResponse {
  id: number;
  name: string;
  email: string;
  service: string;
  lengthOfService: string;
  presentPostHeld: string;
  placeOfPosting: string;
  officeId: number;
  officeName: string;
  departmentId: number;
  departmentName: string;
}
