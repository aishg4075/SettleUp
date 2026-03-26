import apiClient from './client';
import { Expense } from '../types';

export async function getExpenses(
  groupId: string,
  page = 1,
  limit = 20,
): Promise<{ expenses: Expense[]; total: number }> {
  const { data } = await apiClient.get(`/groups/${groupId}/expenses`, {
    params: { page, limit },
  });
  return data;
}

export async function getExpense(groupId: string, id: string): Promise<Expense> {
  const { data } = await apiClient.get(`/groups/${groupId}/expenses/${id}`);
  return data;
}

export async function createExpense(
  groupId: string,
  expense: {
    description: string;
    amount: number;
    category?: string;
    splits: { userId: string; amount: number }[];
  },
): Promise<Expense> {
  const { data } = await apiClient.post(`/groups/${groupId}/expenses`, expense);
  return data;
}

export async function updateExpense(
  groupId: string,
  id: string,
  updates: {
    description?: string;
    amount?: number;
    category?: string;
    splits?: { userId: string; amount: number }[];
  },
): Promise<Expense> {
  const { data } = await apiClient.put(`/groups/${groupId}/expenses/${id}`, updates);
  return data;
}

export async function deleteExpense(groupId: string, id: string): Promise<void> {
  await apiClient.delete(`/groups/${groupId}/expenses/${id}`);
}
