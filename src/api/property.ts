import type { PropertyRequest, PropertyResponse } from '@/types/property';
import { authApi } from './client';

// 1. The Core Unified API (Secured and perfectly matching the backend)
export const propertyApi = {
  getAll: () => 
    authApi.get<PropertyResponse[]>('/employee/property/get').then((r) => r.data),

  getById: (id: number) =>
    authApi.get<PropertyResponse>(`/employee/property/get/${id}`).then((r) => r.data),

  getByIprId: (iprId: number) =>
    authApi.get<PropertyResponse[]>(`/employee/property/get/ipr/${iprId}`).then((r) => r.data),

  add: (data: PropertyRequest) =>
    authApi.post<PropertyResponse>('/employee/property/add', data).then((r) => r.data),

  update: (id: number, data: PropertyRequest) =>
    authApi.put<PropertyResponse>(`/employee/property/update/${id}`, data).then((r) => r.data),

  remove: (id: number) => 
    authApi.delete<void>(`/employee/property/delete/${id}`).then((r) => r.data),
};

export const employeePropertyApi = propertyApi;
export const hodPropertyApi = propertyApi;