import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as authService from '@/services/authService';
import type { AuthSession, LoginPayload, RegisterPayload } from '@/services/authService';
import type { User, Organization } from '@/types';

interface AuthContextValue {
  user: User | null;
  organization: Organization | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<AuthSession>;
  register: (payload: RegisterPayload) => Promise<AuthSession>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore session on mount via refresh cookie
  useEffect(() => {
    let cancelled = false;
    authService
      .fetchSession()
      .then((session) => {
        if (!cancelled && session) {
          setUser(session.user);
          setOrganization(session.organization);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Global session-expired listener (fired by API client when refresh fails)
  useEffect(() => {
    const handler = () => {
      setUser(null);
      setOrganization(null);
    };
    window.addEventListener('maintainos:session-expired', handler);
    return () => window.removeEventListener('maintainos:session-expired', handler);
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    const session = await authService.login(payload);
    setUser(session.user);
    setOrganization(session.organization);
    return session;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const session = await authService.register(payload);
    setUser(session.user);
    setOrganization(session.organization);
    return session;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
    setOrganization(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      organization,
      isLoading,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
    }),
    [user, organization, isLoading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
