import type { IprDeclarationRequest, IprDeclarationResponse } from '@/types/declaration';
import { authApi } from './client';

export const declarationApi = {
  getByIprId: (iprId: number) =>
    authApi
      .get<IprDeclarationResponse>(`/employee/ipr-declaration/get/ipr/${iprId}`)
      .then((r) => r.data),

  add: (data: IprDeclarationRequest) =>
    authApi
      .post<IprDeclarationResponse>('/employee/ipr-declaration/add', data)
      .then((r) => r.data),

  update: (id: number, data: IprDeclarationRequest) =>
    authApi
      .put<IprDeclarationResponse>(`/employee/ipr-declaration/update/${id}`, data)
      .then((r) => r.data),

  remove: (id: number) => 
    authApi
      .delete<void>(`/employee/ipr-declaration/delete/${id}`)
      .then((r) => r.data),
};