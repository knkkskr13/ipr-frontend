import { api } from './client';
import type { EmployeeResponse } from '@/types/employee';
import type { IprReturnRequest, IprReturnUpdateRequest, IprReturnResponse, IprWorkflowLogResponse } from '@/types/iprReturn';
import type { PropertyRequest, PropertyResponse } from '@/types/property';
import type { IprDeclarationRequest, IprDeclarationResponse } from '@/types/declaration';
import type { IprNotificationResponse } from '@/types/notification';

export const employeeMeApi = {
  getMe: (): Promise<EmployeeResponse> => api.get('/employee/me').then(r => r.data),
};

export const employeeIprReturnApi = {
  getAll: (): Promise<IprReturnResponse[]> => api.get('/employee/ipr-return/get').then(r => r.data),
  getById: (id: number): Promise<IprReturnResponse> => api.get(`/employee/ipr-return/get/${id}`).then(r => r.data),
  add: (data: IprReturnRequest): Promise<IprReturnResponse> => api.post('/employee/ipr-return/add', data).then(r => r.data),
  update: (id: number, data: IprReturnUpdateRequest): Promise<IprReturnResponse> => api.put(`/employee/ipr-return/update/${id}`, data).then(r => r.data),
  submit: (id: number): Promise<IprReturnResponse> => api.put(`/employee/ipr-return/submit/${id}`).then(r => r.data),
  delete: (id: number): Promise<void> => api.delete(`/employee/ipr-return/delete/${id}`).then(r => r.data),
};

export const employeePropertyApi = {
  getByIprId: (iprId: number): Promise<PropertyResponse[]> => api.get(`/employee/property/get/${iprId}`).then(r => r.data),
  add: (data: PropertyRequest): Promise<PropertyResponse> => api.post('/employee/property/add', data).then(r => r.data),
  update: (id: number, data: PropertyRequest): Promise<PropertyResponse> => api.put(`/employee/property/update/${id}`, data).then(r => r.data),
  delete: (id: number): Promise<void> => api.delete(`/employee/property/delete/${id}`).then(r => r.data),
};

export const employeeDeclarationApi = {
  getByIprId: (iprId: number): Promise<IprDeclarationResponse> => api.get(`/employee/declaration/get/${iprId}`).then(r => r.data),
  add: (data: IprDeclarationRequest): Promise<IprDeclarationResponse> => api.post('/employee/declaration/add', data).then(r => r.data),
  update: (id: number, data: IprDeclarationRequest): Promise<IprDeclarationResponse> => api.put(`/employee/declaration/update/${id}`, data).then(r => r.data),
  delete: (id: number): Promise<void> => api.delete(`/employee/declaration/delete/${id}`).then(r => r.data),
};

export const employeeWorkflowLogApi = {
  getByIprId: (iprId: number): Promise<IprWorkflowLogResponse[]> => api.get(`/employee/workflow-log/get/${iprId}`).then(r => r.data),
};

export const employeeNotificationApi = {
  getActive: (officeId: number): Promise<IprNotificationResponse> => api.get(`/employee/notification/get/active/${officeId}`).then(r => r.data),
};