import type { ErrorResponse } from '@/types/common';
import { clearAuth, getToken } from '@/utils/tokenStorage';
import axios, { AxiosError } from 'axios';

// All requests go to /api/v1/*
const baseURL = import.meta.env.VITE_API_BASE_URL
  ? `${import.meta.env.VITE_API_BASE_URL}/api/v1`
  : '/api/v1';

// ---------------------------------------------------------
// 1. Base API (Unauthenticated - Used for Login)
// ---------------------------------------------------------
export const baseApi = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ---------------------------------------------------------
// 2. Auth API (Authenticated - Used for everything else)
// ---------------------------------------------------------
export const authApi = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach the unified JWT token to every outgoing request
authApi.interceptors.request.use((config) => {
  const token = getToken('auth'); // Pulling from our new single 'auth' key
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Normalize errors and automatically clear auth state on 401 (Unauthorized)
authApi.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ErrorResponse>) => {
    if (error.response?.status === 401) {
      clearAuth('auth'); // Wipes the token if the backend rejects it
      // Optional: You could force a window reload here to kick them to the login screen instantly
       window.location.href = '/login'; 
    }
    console.error("DEBUG - Axios Error Trace:", error);
    console.error("DEBUG - Response Data:", error.response?.data);
    const backendMessage = error.response?.data?.message;
    const message =
      backendMessage ||
      error.message ||
      'Something went wrong. Please try again.';

    return Promise.reject(new Error(message));
  },
);