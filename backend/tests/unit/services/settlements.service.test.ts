import '../../setup';
import { createTestUser, createTestGroup, addTestMember, createTestExpense } from '../../setup';
import * as settlementsService from '../../../src/modules/settlements/settlements.service';

jest.mock('../../../src/socket', () => ({
  getIO: () => ({ to: () => ({ emit: jest.fn() }) }),
}));

describe('SettlementsService', () => {
  let adminId: string;
  let member2Id: string;
  let member3Id: string;
  let groupId: string;
  beforeAll(async () => {
    const { user: admin } = await createTestUser({ displayName: 'Admin' });
    adminId = admin.id;

    const { user: m2 } = await createTestUser({ displayName: 'Member 2' });
    member2Id = m2.id;

    const { user: m3 } = await createTestUser({ displayName: 'Member 3' });
    member3Id = m3.id;

    const group = await createTestGroup(adminId, 'Settle Service Group');
    groupId = group.id;
    await addTestMember(groupId, member2Id);
    await addTestMember(groupId, member3Id);

    // Admin paid 300, split equally among 3
    await createTestExpense(groupId, adminId, 300, [
      { userId: adminId, amount: 100 },
      { userId: member2Id, amount: 100 },
      { userId: member3Id, amount: 100 },
    ]);

    // Member2 paid 150, split between admin and member2
    await createTestExpense(groupId, member2Id, 150, [
      { userId: adminId, amount: 75 },
      { userId: member2Id, amount: 75 },
    ]);
  });

  describe('getGroupBalances', () => {
    it('should return balances for all members', async () => {
      const balances = await settlementsService.getGroupBalances(groupId, adminId);
      expect(balances.length).toBeGreaterThanOrEqual(2);

      // Net balance sum should be approximately 0
      const sum = balances.reduce((s, b) => s + parseFloat(b.net_balance), 0);
      expect(Math.abs(sum)).toBeLessThan(1);
    });

    it('should throw for non-member', async () => {
      const { user: outsider } = await createTestUser();
      await expect(settlementsService.getGroupBalances(groupId, outsider.id)).rejects.toThrow('not a member');
    });
  });

  describe('getOptimalSettlements', () => {
    it('should return minimum transactions', async () => {
      const settlements = await settlementsService.getOptimalSettlements(groupId, adminId);
      expect(Array.isArray(settlements)).toBe(true);

      for (const s of settlements) {
        expect(s.amount).toBeGreaterThan(0);
        expect(s.from).toBeDefined();
        expect(s.to).toBeDefined();
        expect(s.from_name).toBeDefined();
        expect(s.to_name).toBeDefined();
      }

      // Should have at most n-1 transactions (3 members -> max 2)
      expect(settlements.length).toBeLessThanOrEqual(2);
    });
  });

  describe('getSettlementComparison', () => {
    it('should return naive vs optimized comparison', async () => {
      const comparison = await settlementsService.getSettlementComparison(groupId, adminId);
      expect(comparison).toHaveProperty('naive');
      expect(comparison).toHaveProperty('optimized');
      expect(comparison).toHaveProperty('reductionPercent');
      expect(comparison.optimized.count).toBeLessThanOrEqual(comparison.naive.count);
    });
  });

  describe('createSettlementRecords', () => {
    it('should create settlement records from optimal plan', async () => {
      const records = await settlementsService.createSettlementRecords(groupId, adminId);
      expect(Array.isArray(records)).toBe(true);
      for (const r of records) {
        expect(r).toHaveProperty('id');
        expect(r).toHaveProperty('group_id');
        expect(r).toHaveProperty('from_user');
        expect(r).toHaveProperty('to_user');
        expect(r.status).toBe('pending');
      }
    });

    it('should throw for non-member', async () => {
      const { user: outsider } = await createTestUser();
      await expect(settlementsService.createSettlementRecords(groupId, outsider.id)).rejects.toThrow('not a member');
    });
  });
});
