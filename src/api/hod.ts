import { api } from './client';
import type { EmployeeResponse } from '@/types/employee';
import type { IprReturnResponse, IprReturnDecisionRequest, IprWorkflowLogResponse } from '@/types/iprReturn';
import type { IprNotificationRequest, IprNotificationUpdateRequest, IprNotificationResponse } from '@/types/notification';

export const hodEmployeeApi = {
  getAll: (): Promise<EmployeeResponse[]> => api.get('/hod/employee/get').then(r => r.data),
};

export const hodIprReturnApi = {
  getAll: (): Promise<IprReturnResponse[]> => api.get('/hod/ipr-return/get').then(r => r.data),
  getPending: (): Promise<IprReturnResponse[]> => api.get('/hod/ipr-return/pending').then(r => r.data),
  getById: (id: number): Promise<IprReturnResponse> => api.get(`/hod/ipr-return/get/${id}`).then(r => r.data),
  getByEmployee: (employeeId: number): Promise<IprReturnResponse[]> => api.get(`/hod/ipr-return/employee/${employeeId}`).then(r => r.data),
  approve: (id: number, data: IprReturnDecisionRequest): Promise<IprReturnResponse> => api.put(`/hod/ipr-return/approve/${id}`, data).then(r => r.data),
  return: (id: number, data: IprReturnDecisionRequest): Promise<IprReturnResponse> => api.put(`/hod/ipr-return/return/${id}`, data).then(r => r.data),
};

export const hodNotificationApi = {
  getAll: (): Promise<IprNotificationResponse[]> => api.get('/hod/notification/get').then(r => r.data),
  getByOffice: (officeId: number): Promise<IprNotificationResponse[]> => api.get(`/hod/notification/get/office/${officeId}`).then(r => r.data),
  getActive: (officeId: number): Promise<IprNotificationResponse> => api.get(`/hod/notification/get/active/${officeId}`).then(r => r.data),
  add: (data: IprNotificationRequest): Promise<IprNotificationResponse> => api.post('/hod/notification/add', data).then(r => r.data),
  update: (id: number, data: IprNotificationUpdateRequest): Promise<IprNotificationResponse> => api.put(`/hod/notification/update/${id}`, data).then(r => r.data),
  delete: (id: number): Promise<void> => api.delete(`/hod/notification/delete/${id}`).then(r => r.data),
};

export const hodWorkflowLogApi = {
  getByIprId: (iprId: number): Promise<IprWorkflowLogResponse[]> => api.get(`/hod/workflow-log/get/${iprId}`).then(r => r.data),
};
