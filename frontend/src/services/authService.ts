import { api, setAccessToken } from './api';
import type { User, Organization } from '@/types';

export interface AuthSession {
  user: User;
  organization: Organization | null;
}

export interface RegisterPayload {
  companyName: string;
  businessType: string;
  industry: string;
  employeeRange: string;
  timezone: string;
  currency: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
  rememberMe: boolean;
}

export async function register(payload: RegisterPayload): Promise<AuthSession> {
  const res = await api.post('/auth/register', payload);
  const { user, organization, accessToken } = res.data.data;
  setAccessToken(accessToken);
  return { user, organization };
}

export async function login(payload: LoginPayload): Promise<AuthSession> {
  const res = await api.post('/auth/login', payload);
  const { user, organization, accessToken } = res.data.data;
  setAccessToken(accessToken);
  return { user, organization };
}

export async function logout(): Promise<void> {
  try {
    await api.post('/auth/logout');
  } finally {
    setAccessToken(null);
  }
}

export async function fetchSession(): Promise<AuthSession | null> {
  // Try to restore session via refresh cookie
  try {
    const refreshRes = await api.post('/auth/refresh');
    setAccessToken(refreshRes.data.data.accessToken);
  } catch {
    return null;
  }

  const meRes = await api.get('/auth/me');
  return meRes.data.data as AuthSession;
}

export async function forgotPassword(email: string): Promise<{ resetToken?: string }> {
  const res = await api.post('/auth/forgot-password', { email });
  return res.data;
}

export async function resetPassword(token: string, password: string): Promise<void> {
  await api.post('/auth/reset-password', { token, password });
}
