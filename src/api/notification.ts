import type {
  DepartmentResponse,
  HodResponse,
  IprNotificationRequest,
  IprNotificationResponse,
  OfficeResponse
} from '@/types/notification';
import { authApi, baseApi } from './client';

// Public endpoints
export const publicNotificationApi = {
  getActiveNotificationForOffice: (officeId: number): Promise<IprNotificationResponse> => 
    baseApi.get(`/ipr-notification/get/active/${officeId}`).then((r) => r.data),
};

// Employee endpoints
export const employeeNotificationApi = {
  getActiveNotificationForOffice: (officeId: number): Promise<IprNotificationResponse> => 
    authApi.get(`/ipr-notification/get/active/${officeId}`).then((r) => r.data),
};

// HOD endpoints
export const hodNotificationApi = {
  // Departments
  getAllDepartments: (): Promise<DepartmentResponse[]> => 
    authApi.get('/department/get').then((r) => r.data),
  
  getDepartmentById: (id: number): Promise<DepartmentResponse> => 
    authApi.get(`/department/get/${id}`).then((r) => r.data),
  
  // Offices
  getAllOffices: (): Promise<OfficeResponse[]> => 
    authApi.get('/office/get').then((r) => r.data),
  
  getOfficeById: (id: number): Promise<OfficeResponse> => 
    authApi.get(`/office/get/${id}`).then((r) => r.data),
  
  getOfficesByDepartment: (departmentId: number): Promise<OfficeResponse[]> => 
    authApi.get(`/office/get/department/${departmentId}`).then((r) => r.data),
  
  addOffice: (data: { name: string; departmentId: number }): Promise<OfficeResponse> => 
    authApi.post('/office/add', data).then((r) => r.data),
  
  updateOffice: (id: number, data: { name: string; departmentId: number }): Promise<OfficeResponse> => 
    authApi.put(`/office/update/${id}`, data).then((r) => r.data),
  
  deleteOffice: (id: number): Promise<void> => 
    authApi.delete(`/office/delete/${id}`).then((r) => r.data),
  
  // IPR Notifications
  getAllNotifications: (): Promise<IprNotificationResponse[]> => 
    authApi.get('/ipr-notification/get').then((r) => r.data),
  
  getActiveNotifications: (): Promise<IprNotificationResponse[]> => 
    authApi.get('/ipr-notification/get/active').then((r) => r.data),
  
  getNotificationsByOffice: (officeId: number): Promise<IprNotificationResponse[]> => 
    authApi.get(`/ipr-notification/get/office/${officeId}`).then((r) => r.data),
  
  addNotification: (data: IprNotificationRequest): Promise<IprNotificationResponse> => 
    authApi.post('/ipr-notification/add', data).then((r) => r.data),
  
  updateNotification: (id: number, data: IprNotificationRequest): Promise<IprNotificationResponse> => 
    authApi.put(`/ipr-notification/update/${id}`, data).then((r) => r.data),
  
  deleteNotification: (id: number): Promise<void> => 
    authApi.delete(`/ipr-notification/delete/${id}`).then((r) => r.data),
};

// Authority endpoints for master data setup (Now secured with authApi!)
export const authorityApi = {
  // Departments
  addDepartment: (data: { name: string }): Promise<DepartmentResponse> => 
    authApi.post('/authority/department/add', data).then((r) => r.data),
  
  updateDepartment: (id: number, data: { name: string }): Promise<DepartmentResponse> => 
    authApi.put(`/authority/department/update/${id}`, data).then((r) => r.data),
  
  deleteDepartment: (id: number): Promise<void> => 
    authApi.delete(`/authority/department/delete/${id}`).then((r) => r.data),
  
  // Offices
  addOffice: (data: { name: string; departmentId: number }): Promise<OfficeResponse> => 
    authApi.post('/authority/office/add', data).then((r) => r.data),
  
  updateOffice: (id: number, data: { name: string; departmentId: number }): Promise<OfficeResponse> => 
    authApi.put(`/authority/office/update/${id}`, data).then((r) => r.data),
  
  deleteOffice: (id: number): Promise<void> => 
    authApi.delete(`/authority/office/delete/${id}`).then((r) => r.data),
  
  // HODs
  addHod: (data: { name: string; email: string; departmentId: number }): Promise<HodResponse> => 
    authApi.post('/authority/hod/add', data).then((r) => r.data),
  
  updateHod: (id: number, data: { name: string; email: string; departmentId: number }): Promise<HodResponse> => 
    authApi.put(`/authority/hod/update/${id}`, data).then((r) => r.data),
  
  deleteHod: (id: number): Promise<void> => 
    authApi.delete(`/authority/hod/delete/${id}`).then((r) => r.data),
};