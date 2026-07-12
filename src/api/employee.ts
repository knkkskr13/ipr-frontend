import type { IprDeclarationRequest, IprDeclarationResponse } from '@/types/declaration';
import type {
  EmployeeRequest,
  EmployeeResponse
} from '@/types/employee';
import type {
  IprReturnRequest,
  IprReturnResponse,
  IprReturnUpdateRequest,
  IprWorkflowLog
} from '@/types/iprReturn';
import type { PropertyRequest, PropertyResponse } from '@/types/property';
import { authApi, baseApi } from './client';

// Public endpoints

export const publicEmployeeApi = {
  getAll: (): Promise<EmployeeResponse[]> => 
    baseApi.get('/employee/employees/get').then((r) => r.data),
  
  getById: (id: number): Promise<EmployeeResponse> => 
    baseApi.get(`/employee/employees/get/${id}`).then((r) => r.data),
};

// Employee endpoints

export const employeeApiEndpoints = {
  getCurrentUser: (): Promise<EmployeeResponse> => 
    authApi.get('/employee/user/get/me').then((r) => r.data),
  
  // IPR Returns
  getAllReturns: (): Promise<IprReturnResponse[]> => 
    authApi.get('/employee/ipr-return/get').then((r) => r.data),
  
  getReturnById: (id: number): Promise<IprReturnResponse> => 
    authApi.get(`/employee/ipr-return/get/${id}`).then((r) => r.data),
  
  getReturnsByEmployee: (employeeId: number): Promise<IprReturnResponse[]> => 
    authApi.get(`/employee/ipr-return/get/employee/${employeeId}`).then((r) => r.data),
  
  addReturn: (data: IprReturnRequest): Promise<IprReturnResponse> => 
    authApi.post('/employee/ipr-return/add', data).then((r) => r.data),
  
  updateReturn: (id: number, data: IprReturnUpdateRequest): Promise<IprReturnResponse> => 
    authApi.put(`/employee/ipr-return/update/${id}`, data).then((r) => r.data),
  
  submitReturn: (id: number): Promise<IprReturnResponse> => 
    authApi.put(`/employee/ipr-return/submit/${id}`).then((r) => r.data),
  
  deleteReturn: (id: number): Promise<void> => 
    authApi.delete(`/employee/ipr-return/delete/${id}`).then((r) => r.data),
  
  // Properties
  getPropertiesByIpr: (iprId: number): Promise<PropertyResponse[]> => 
    authApi.get(`/employee/property/get/ipr/${iprId}`).then((r) => r.data),
  
  addProperty: (data: PropertyRequest): Promise<PropertyResponse> => 
    authApi.post('/employee/property/add', data).then((r) => r.data),
  
  updateProperty: (id: number, data: PropertyRequest): Promise<PropertyResponse> => 
    authApi.put(`/employee/property/update/${id}`, data).then((r) => r.data),
  
  deleteProperty: (id: number): Promise<void> => 
    authApi.delete(`/employee/property/delete/${id}`).then((r) => r.data),
  
  // Declaration
  getDeclarationByIpr: (iprId: number): Promise<IprDeclarationResponse> => 
    authApi.get(`/employee/ipr-declaration/get/ipr/${iprId}`).then((r) => r.data),
  
  addDeclaration: (data: IprDeclarationRequest): Promise<IprDeclarationResponse> => 
    authApi.post('/employee/ipr-declaration/add', data).then((r) => r.data),
  
  updateDeclaration: (id: number, data: IprDeclarationRequest): Promise<IprDeclarationResponse> => 
    authApi.put(`/employee/ipr-declaration/update/${id}`, data).then((r) => r.data),
  
  deleteDeclaration: (id: number): Promise<void> => 
    authApi.delete(`/employee/ipr-declaration/delete/${id}`).then((r) => r.data),
  
  // Workflow Log
  getWorkflowLogs: (id: number): Promise<IprWorkflowLog[]> =>
    authApi.get(`/employee/ipr-return/get/${id}/workflow-logs`).then((r) => r.data),
};

// HOD endpoints for employee management

export const hodEmployeeApi = {
  getAll: (): Promise<EmployeeResponse[]> => 
    authApi.get('/employee/employees/get').then((r) => r.data),
  
  getById: (id: number): Promise<EmployeeResponse> => 
    authApi.get(`/employee/employees/get/${id}`).then((r) => r.data),
  
  add: (data: EmployeeRequest): Promise<EmployeeResponse> => 
    authApi.post('/employee/employees/add', data).then((r) => r.data),
  
  update: (id: number, data: EmployeeRequest): Promise<EmployeeResponse> => 
    authApi.put(`/employee/employees/update/${id}`, data).then((r) => r.data),
  
  remove: (id: number): Promise<void> => 
    authApi.delete(`/employee/employees/delete/${id}`).then((r) => r.data),
};
