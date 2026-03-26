import apiClient from './client';
import { User } from '../types';

export async function devLogin(email: string, displayName: string): Promise<{ token: string; user: User }> {
  const { data } = await apiClient.post('/auth/dev-login', { email, displayName });
  return data;
}

export async function getMe(): Promise<User> {
  const { data } = await apiClient.get('/auth/me');
  return data;
}

export async function logout(): Promise<void> {
  await apiClient.post('/auth/logout');
}
