import axios from 'axios';
import type { AxiosError, AxiosResponse } from 'axios';
import type { ErrorResponse } from '@/types/common';
import { getToken, clearAuth } from '@/utils/tokenStorage';

// Simple event emitter for auth failures
type UnauthorizedListener = () => void;
const unauthorizedListeners: UnauthorizedListener[] = [];

export const onUnauthorized = (listener: UnauthorizedListener) => {
  unauthorizedListeners.push(listener);
  return () => {
    const index = unauthorizedListeners.indexOf(listener);
    if (index > -1) unauthorizedListeners.splice(index, 1);
  };
};

const triggerUnauthorized = () => {
  clearAuth();
  unauthorizedListeners.forEach(listener => listener());
};

const baseURL = import.meta.env.VITE_API_BASE_URL
  ? `${import.meta.env.VITE_API_BASE_URL}/api/v1`
  : '/api/v1';

export const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response: AxiosResponse) => {
    // If the response is HTML (often happens with misconfigured static site proxies returning index.html)
    const contentType = response.headers['content-type'];
    if (typeof contentType === 'string' && contentType.includes('text/html')) {
      return Promise.reject(new Error('API returned an HTML page instead of JSON. Check VITE_API_BASE_URL configuration.'));
    }
    return response;
  },
  (error: AxiosError<ErrorResponse>) => {
    if (error.response?.status === 401) {
      triggerUnauthorized();
    }
    const data = error.response?.data;
    const message = data?.error || data?.message || error.message || 'Something went wrong.';
    return Promise.reject(new Error(message));
  }
);
