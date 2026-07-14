export interface IprNotificationRequest {
  session: string;
  message: string;
  officeId: number;
  startDate: string;
  endDate: string;
  active: boolean;
}

export interface IprNotificationUpdateRequest {
  session: string;
  message: string;
  officeId: number;
  startDate: string;
  endDate: string;
  active: boolean;
}

export interface IprNotificationResponse {
  id: number;
  session: string;
  message: string;
  startDate: string;
  endDate: string;
  active: boolean;
  officeId: number;
  officeName: string;
  departmentId: number;
  departmentName: string;
}
