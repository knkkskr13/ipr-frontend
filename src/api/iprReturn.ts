import type {
  IprReturnRequest,
  IprReturnResponse,
  IprReturnUpdateRequest,
  IprWorkflowLog,
} from '@/types/iprReturn';
import { authApi } from './client';

// 1. The Unified API (No /hod or /employee prefixes!)
export const iprReturnApi = {
  getAll: () => 
    authApi.get<IprReturnResponse[]>('/ipr-return/get').then((r) => r.data),

  getDepartmentReturns: () =>
    authApi.get<IprReturnResponse[]>('/ipr-return/get/department').then((r) => r.data),
  
  getPending: () =>
    authApi.get<IprReturnResponse[]>('/ipr-return/get/pending').then((r) => r.data),

  getById: (id: number) =>
    authApi.get<IprReturnResponse>(`/ipr-return/get/${id}`).then((r) => r.data),

  getByEmployeeId: (employeeId: number) =>
    authApi.get<IprReturnResponse[]>(`/ipr-return/get/employee/${employeeId}`).then((r) => r.data),

  add: (data: IprReturnRequest) =>
    authApi.post<IprReturnResponse>('/ipr-return/add', data).then((r) => r.data),

  update: (id: number, data: IprReturnUpdateRequest) =>
    authApi.put<IprReturnResponse>(`/ipr-return/update/${id}`, data).then((r) => r.data),

  submit: (id: number) =>
    authApi.put<IprReturnResponse>(`/ipr-return/submit/${id}`).then((r) => r.data),

  approve: (id: number, remarks?: string) =>
    authApi.put<IprReturnResponse>(`/ipr-return/approve/${id}`, { remarks }).then((r) => r.data),

  returnFiling: (id: number, remarks: string) =>
    authApi.put(`/ipr-return/return/${id}`, { remarks }).then((r) => r.data),

  remove: (id: number) => 
    authApi.delete<void>(`/ipr-return/delete/${id}`).then((r) => r.data),

  getWorkflowLog: (iprId: number) =>
    authApi.get<IprWorkflowLog[]>(`/workflow-log/get/ipr/${iprId}`).then((r) => r.data),
};

// 2. Export the exact same object under the employee name 
// This guarantees we don't break any of your Employee Dashboard pages!
export const employeeIprReturnApi = iprReturnApi;