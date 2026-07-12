const AUTH_TOKEN_KEY = 'ipr_auth_token';
const CURRENT_ROLE_KEY = 'ipr_current_role';

// We keep the 'key' parameter so it matches what we wrote in AuthContext, 
// but under the hood, it always targets the single, unified token key.
export function getToken(_key?: string): string | null {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function setToken(_key: string, token: string): void {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
}

export function clearAuth(_key?: string): void {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(CURRENT_ROLE_KEY);
}

export function getCurrentRole(): 'HOD' | 'EMPLOYEE' | null {
  const role = localStorage.getItem(CURRENT_ROLE_KEY);
  return role === 'HOD' || role === 'EMPLOYEE' ? role : null;
}

export function setCurrentRole(role: 'HOD' | 'EMPLOYEE'): void {
  localStorage.setItem(CURRENT_ROLE_KEY, role);
}