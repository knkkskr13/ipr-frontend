import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { ReactNode } from 'react';
// We will assume you have a unified api client now, or just use one of them as the base
import { authApi } from '@/api/client'; // You may need to create this in your client.ts!
import { decodeToken, isTokenExpired } from '@/utils/jwt';
import { getToken, setToken as persistToken, clearAuth, setCurrentRole } from '@/utils/tokenStorage';
import type { CurrentUser, LoginRequest, MeResponse } from '@/types/auth'; // Updated types

interface AuthContextValue {
  user: CurrentUser | null;
  username: string | null;
  role: 'HOD' | 'EMPLOYEE' | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  viewMode: 'ADMIN' | 'PERSONAL';
  toggleViewMode: () => void;
  // Login now only takes credentials, no role parameter, and returns the assigned role
  login: (data: LoginRequest) => Promise<'HOD' | 'EMPLOYEE'>; 
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [role, setRole] = useState<'HOD' | 'EMPLOYEE' | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'ADMIN' | 'PERSONAL'>('ADMIN');

  const toggleViewMode = useCallback(() => {
    setViewMode((prev) => (prev === 'ADMIN' ? 'PERSONAL' : 'ADMIN'));
  }, []);

  const loadFromToken = useCallback(async () => {
    // We now just check for a 'unified' token, or whatever key you want to use
    const token = getToken('auth'); 
    
    if (!token) {
      clearAuth('auth');
      setIsLoading(false);
      return;
    }

    const decoded = decodeToken(token);
    if (!decoded || isTokenExpired(decoded)) {
      clearAuth('auth');
      setIsLoading(false);
      return;
    }

    setUsername(decoded.sub);
    setRole(decoded.role as 'HOD' | 'EMPLOYEE');

    try {
      // Unified endpoint to get the user's profile
      const me = await authApi.get('/user/get/me').then((r) => r.data) as MeResponse;
      setUser(me);
    } catch {
      clearAuth('auth');
      setUsername(null);
      setRole(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFromToken();
  }, [loadFromToken]);

  const login = useCallback(
    async (data: LoginRequest): Promise<'HOD' | 'EMPLOYEE'> => {
      // Hit the single, unified backend login endpoint
      const response = await authApi.post('/auth/login', data);
      
      const assignedRole = response.data.role; // The backend tells us the role
      const token = response.data.token;

      // Save under a single unified key
      persistToken('auth', token);
      setCurrentRole(assignedRole);
      
      await loadFromToken();
      
      return assignedRole; // Return it so LoginPage knows where to redirect
    },
    [loadFromToken],
  );

  const logout = useCallback(() => {
    clearAuth('auth');
    setUser(null);
    setUsername(null);
    setRole(null);
    window.location.href = '/login';
  }, []);

  const refreshUser = useCallback(async () => {
    if (!role) return;
    try {
      const me = await authApi.get('/user/get/me').then((r) => r.data) as MeResponse;
      setUser(me);
    } catch (error) {
      console.error('Failed to refresh user:', error);
      logout();
    }
  }, [role, logout]);

  return (
    <AuthContext.Provider
      value={{
        user,
        username,
        role,
        isAuthenticated: Boolean(username),
        isLoading,
        viewMode,        
        toggleViewMode,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}