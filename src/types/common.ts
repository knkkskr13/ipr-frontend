export type IprStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'RETURNED' | 'FORWARDED';
export type WorkflowAction = 'CREATED' | 'SUBMITTED' | 'APPROVED' | 'RETURNED' | 'FORWARDED';

export interface ErrorResponse {
  timestamp: string;
  status: number;
  message?: string;
  error?: string;
}
