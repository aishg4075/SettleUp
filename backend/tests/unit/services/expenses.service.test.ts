import '../../setup';
import { createTestUser, createTestGroup, addTestMember } from '../../setup';
import * as expensesService from '../../../src/modules/expenses/expenses.service';

jest.mock('../../../src/socket', () => ({
  getIO: () => ({ to: () => ({ emit: jest.fn() }) }),
}));

describe('ExpensesService', () => {
  let adminId: string;
  let memberId: string;
  let groupId: string;

  beforeAll(async () => {
    const { user: admin } = await createTestUser();
    adminId = admin.id;
    const { user: member } = await createTestUser();
    memberId = member.id;
    const group = await createTestGroup(adminId, 'Expense Service Group');
    groupId = group.id;
    await addTestMember(groupId, memberId);
  });

  describe('createExpense', () => {
    it('should create expense with splits', async () => {
      const result = await expensesService.createExpense(groupId, adminId, {
        description: 'Lunch',
        amount: 100,
        category: 'food',
        splits: [
          { userId: adminId, amount: 50 },
          { userId: memberId, amount: 50 },
        ],
      });

      expect(result.description).toBe('Lunch');
      expect(result.splits).toHaveLength(2);
    });

    it('should reject non-member payer', async () => {
      const { user: outsider } = await createTestUser();
      await expect(
        expensesService.createExpense(groupId, outsider.id, {
          description: 'Outsider Expense',
          amount: 50,
          category: 'general',
          splits: [{ userId: adminId, amount: 50 }],
        }),
      ).rejects.toThrow('not a member');
    });
  });

  describe('getGroupExpenses', () => {
    it('should return paginated expenses', async () => {
      const result = await expensesService.getGroupExpenses(groupId, 1, 10);
      expect(result).toHaveProperty('expenses');
      expect(result).toHaveProperty('total');
      expect(Array.isArray(result.expenses)).toBe(true);
    });
  });

  describe('getExpenseById', () => {
    it('should return expense with splits', async () => {
      const created = await expensesService.createExpense(groupId, adminId, {
        description: 'Detail Test',
        amount: 80,
        category: 'general',
        splits: [
          { userId: adminId, amount: 40 },
          { userId: memberId, amount: 40 },
        ],
      });

      const result = await expensesService.getExpenseById(created.id);
      expect(result).not.toBeNull();
      expect(result!.description).toBe('Detail Test');
      expect(result!.splits).toHaveLength(2);
    });

    it('should return null for non-existent expense', async () => {
      const result = await expensesService.getExpenseById('00000000-0000-0000-0000-000000000000');
      expect(result).toBeNull();
    });
  });

  describe('updateExpense', () => {
    it('should update description', async () => {
      const created = await expensesService.createExpense(groupId, adminId, {
        description: 'Before Update',
        amount: 60,
        category: 'general',
        splits: [{ userId: adminId, amount: 60 }],
      });

      const updated = await expensesService.updateExpense(created.id, adminId, {
        description: 'After Update',
      });
      expect(updated.description).toBe('After Update');
    });

    it('should reject update from non-payer', async () => {
      const created = await expensesService.createExpense(groupId, adminId, {
        description: 'No Update',
        amount: 50,
        category: 'general',
        splits: [{ userId: adminId, amount: 50 }],
      });

      await expect(
        expensesService.updateExpense(created.id, memberId, { description: 'Nope' }),
      ).rejects.toThrow('Only the payer');
    });
  });

  describe('deleteExpense', () => {
    it('should delete expense as payer', async () => {
      const created = await expensesService.createExpense(groupId, adminId, {
        description: 'Delete This',
        amount: 40,
        category: 'general',
        splits: [{ userId: adminId, amount: 40 }],
      });

      await expensesService.deleteExpense(created.id, adminId, groupId);
      const result = await expensesService.getExpenseById(created.id);
      expect(result).toBeNull();
    });

    it('should throw for non-existent expense', async () => {
      await expect(
        expensesService.deleteExpense('00000000-0000-0000-0000-000000000000', adminId, groupId),
      ).rejects.toThrow('not found');
    });
  });
});
