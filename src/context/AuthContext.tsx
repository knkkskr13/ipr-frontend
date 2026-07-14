import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import type { LoginRequest, CurrentUser, UserRole } from '@/types/auth';
import { authApi } from '@/api/auth';
import { getStoredUser, setStoredUser, setToken, clearAuth as clearStorageAuth, getToken } from '@/utils/tokenStorage';
import { decodeToken, isTokenExpired } from '@/utils/jwt';
import { onUnauthorized } from '@/api/client';

interface AuthContextValue {
  user: CurrentUser | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (data: LoginRequest) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const initAuth = () => {
      const storedUser = getStoredUser();
      const token = getToken();

      if (storedUser && token) {
        const decoded = decodeToken(token);
        if (!isTokenExpired(decoded)) {
          setUser(storedUser);
        } else {
          clearStorageAuth();
          setUser(null);
        }
      } else {
        clearStorageAuth();
        setUser(null);
      }
      setIsLoading(false);
    };

    initAuth();
  }, []);

  useEffect(() => {
    const unsubscribe = onUnauthorized(() => {
      setUser(null);
    });
    return unsubscribe;
  }, []);

  const login = async (data: LoginRequest) => {
    const res = await authApi.login(data);
    const currentUser: CurrentUser = {
      token: res.token,
      username: res.username,
      role: res.role,
      userId: res.userId,
      employeeId: res.employeeId,
      name: res.name
    };
    setToken(res.token);
    setStoredUser(currentUser);
    setUser(currentUser);
  };

  const logout = () => {
    clearStorageAuth();
    setUser(null);
  };

  const value: AuthContextValue = {
    user,
    role: user?.role || null,
    isAuthenticated: !!user,
    isLoading,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
