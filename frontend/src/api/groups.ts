import apiClient from './client';
import { Group, GroupMember } from '../types';

export async function getGroups(): Promise<Group[]> {
  const { data } = await apiClient.get('/groups');
  return data;
}

export async function getGroup(id: string): Promise<Group & { members: GroupMember[] }> {
  const { data } = await apiClient.get(`/groups/${id}`);
  return data;
}

export async function createGroup(name: string, description?: string, currency?: string): Promise<Group> {
  const { data } = await apiClient.post('/groups', { name, description, currency });
  return data;
}

export async function updateGroup(id: string, updates: { name?: string; description?: string }): Promise<Group> {
  const { data } = await apiClient.put(`/groups/${id}`, updates);
  return data;
}

export async function deleteGroup(id: string): Promise<void> {
  await apiClient.delete(`/groups/${id}`);
}

export async function addMember(groupId: string, email: string): Promise<GroupMember> {
  const { data } = await apiClient.post(`/groups/${groupId}/members`, { email });
  return data;
}

export async function removeMember(groupId: string, userId: string): Promise<void> {
  await apiClient.delete(`/groups/${groupId}/members/${userId}`);
}
