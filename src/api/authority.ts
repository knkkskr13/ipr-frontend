import { api } from './client';
import type { DepartmentRequest, DepartmentResponse } from '@/types/department';
import type { OfficeRequest, OfficeResponse } from '@/types/office';
import type { EmployeeRequest, EmployeeResponse } from '@/types/employee';
import type { UserCredentialRequest, UserUpdateRequest, UserResponse } from '@/types/user';
import type { IprReturnResponse, IprReturnDecisionRequest, IprWorkflowLogResponse } from '@/types/iprReturn';
import type { PropertyResponse } from '@/types/property';
import type { IprDeclarationResponse } from '@/types/declaration';

export const authorityDepartmentApi = {
  getAll: (): Promise<DepartmentResponse[]> => api.get('/authority/department/get').then(r => r.data),
  getById: (id: number): Promise<DepartmentResponse> => api.get(`/authority/department/get/${id}`).then(r => r.data),
  add: (data: DepartmentRequest): Promise<DepartmentResponse> => api.post('/authority/department/add', data).then(r => r.data),
  update: (id: number, data: DepartmentRequest): Promise<DepartmentResponse> => api.put(`/authority/department/update/${id}`, data).then(r => r.data),
  delete: (id: number): Promise<void> => api.delete(`/authority/department/delete/${id}`).then(r => r.data),
};

export const authorityOfficeApi = {
  getAll: (): Promise<OfficeResponse[]> => api.get('/authority/office/get').then(r => r.data),
  getById: (id: number): Promise<OfficeResponse> => api.get(`/authority/office/get/${id}`).then(r => r.data),
  getByDepartment: (deptId: number): Promise<OfficeResponse[]> => api.get(`/authority/office/get/department/${deptId}`).then(r => r.data),
  add: (data: OfficeRequest): Promise<OfficeResponse> => api.post('/authority/office/add', data).then(r => r.data),
  update: (id: number, data: OfficeRequest): Promise<OfficeResponse> => api.put(`/authority/office/update/${id}`, data).then(r => r.data),
  delete: (id: number): Promise<void> => api.delete(`/authority/office/delete/${id}`).then(r => r.data),
};

export const authorityEmployeeApi = {
  getAll: (): Promise<EmployeeResponse[]> => api.get('/authority/employee/get').then(r => r.data),
  getById: (id: number): Promise<EmployeeResponse> => api.get(`/authority/employee/get/${id}`).then(r => r.data),
  add: (data: EmployeeRequest): Promise<EmployeeResponse> => api.post('/authority/employee/add', data).then(r => r.data),
  update: (id: number, data: EmployeeRequest): Promise<EmployeeResponse> => api.put(`/authority/employee/update/${id}`, data).then(r => r.data),
  delete: (id: number): Promise<void> => api.delete(`/authority/employee/delete/${id}`).then(r => r.data),
};

export const authorityUserApi = {
  getAll: (): Promise<UserResponse[]> => api.get('/authority/user/get').then(r => r.data),
  create: (data: UserCredentialRequest): Promise<UserResponse> => api.post('/authority/user/create', data).then(r => r.data),
  update: (id: number, data: UserUpdateRequest): Promise<UserResponse> => api.put(`/authority/user/update/${id}`, data).then(r => r.data),
  delete: (id: number): Promise<void> => api.delete(`/authority/user/delete/${id}`).then(r => r.data),
};

export const authorityIprReturnApi = {
  getAll: (): Promise<IprReturnResponse[]> => api.get('/authority/ipr-return/get').then(r => r.data),
  getById: (id: number): Promise<IprReturnResponse> => api.get(`/authority/ipr-return/get/${id}`).then(r => r.data),
  getHodPending: (): Promise<IprReturnResponse[]> => api.get('/authority/ipr-return/hod/pending').then(r => r.data),
  approve: (id: number, data: IprReturnDecisionRequest): Promise<IprReturnResponse> => api.put(`/authority/ipr-return/approve/${id}`, data).then(r => r.data),
  return: (id: number, data: IprReturnDecisionRequest): Promise<IprReturnResponse> => api.put(`/authority/ipr-return/return/${id}`, data).then(r => r.data),
};

export const authorityPropertyApi = {
  getByIprId: (iprId: number): Promise<PropertyResponse[]> => api.get(`/authority/property/get/${iprId}`).then(r => r.data),
};

export const authorityDeclarationApi = {
  getByIprId: (iprId: number): Promise<IprDeclarationResponse> => api.get(`/authority/declaration/get/${iprId}`).then(r => r.data),
};

export const authorityWorkflowLogApi = {
  getByIprId: (iprId: number): Promise<IprWorkflowLogResponse[]> => api.get(`/authority/workflow-log/get/${iprId}`).then(r => r.data),
};

