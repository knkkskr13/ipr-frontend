import type {
  LoginRequest,
  LoginResponse,
  MeResponse
} from '@/types/auth';
import { authApi, baseApi } from './client';

export const authenticationApi = {
  // Use baseApi for login since we don't have a JWT token yet
  login: (data: LoginRequest): Promise<LoginResponse> => {
    return baseApi.post('/auth/login', data).then((res) => res.data);
  },
  
  // Use authApi here because it automatically attaches the JWT token
  getCurrentUser: (): Promise<MeResponse> => {
    return authApi.get('/user/get/me').then((res) => res.data);
  },
};