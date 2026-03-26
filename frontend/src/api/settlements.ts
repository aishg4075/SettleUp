import apiClient from './client';
import { Balance, Settlement, SettlementComparison } from '../types';

export async function getBalances(groupId: string): Promise<Balance[]> {
  const { data } = await apiClient.get(`/groups/${groupId}/balances`);
  return data;
}

export async function getSettlements(groupId: string): Promise<Settlement[]> {
  const { data } = await apiClient.get(`/groups/${groupId}/settlements`);
  return data;
}

export async function getComparison(groupId: string): Promise<SettlementComparison> {
  const { data } = await apiClient.get(`/groups/${groupId}/settlements/compare`);
  return data;
}

export async function completeSettlement(groupId: string, id: string): Promise<void> {
  await apiClient.post(`/groups/${groupId}/settlements/${id}/complete`);
}
