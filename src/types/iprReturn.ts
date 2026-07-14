import type { IprStatus, WorkflowAction } from './common';

export interface IprReturnRequest {
  reportingYear: string;
  asOnDate: string;           // ISO yyyy-MM-dd
  totalAnnualIncome: number;  // BigDecimal on backend → number on frontend
  isNoProperty: boolean;
}

export interface IprReturnUpdateRequest {
  reportingYear: string;
  asOnDate: string;
  totalAnnualIncome: number;
  isNoProperty: boolean;
}

export interface IprReturnDecisionRequest {
  remarks?: string;
}

export interface IprReturnResponse {
  iprId: number;
  employeeId: number;
  employeeName: string;
  officeName: string;
  departmentName: string;
  reportingYear: string;
  asOnDate: string;
  totalAnnualIncome: number;
  isNoProperty: boolean;
  status: IprStatus;
  submittedAt: string | null;
  approvedAt: string | null;
}

export interface IprWorkflowLogResponse {
  id: number;
  iprReturnId: number;
  action: WorkflowAction;
  actionByUserId: number;
  actionByUserName?: string;
  role: string;
  remarks: string | null;
  actionDate: string;
}
