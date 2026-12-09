import { apiFetch, setStoredToken } from '../api/client';

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
}

export interface AuthSessionResponse {
  access_token: string;
  user: AuthUser;
}

export async function signUpWithEmail(
  name: string,
  email: string,
  password: string,
): Promise<AuthSessionResponse> {
  const res = await apiFetch<AuthSessionResponse>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ name: name.trim(), email: email.trim(), password }),
  });
  if (res.access_token) {
    setStoredToken(res.access_token);
  }
  return res;
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<AuthSessionResponse> {
  const res = await apiFetch<AuthSessionResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim(), password }),
  });
  if (res.access_token) {
    setStoredToken(res.access_token);
  }
  return res;
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  return apiFetch<AuthUser>('/api/auth/me');
}

export async function signOut(): Promise<void> {
  setStoredToken(null);
}
