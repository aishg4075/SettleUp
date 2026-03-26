import { CreateExpenseSchema, UpdateExpenseSchema, ExpenseQuerySchema } from '../../../src/modules/expenses/expenses.schemas';
import { CreateGroupSchema, AddMemberSchema } from '../../../src/modules/groups/groups.schemas';
import { SearchUsersSchema } from '../../../src/modules/users/users.schemas';

describe('Schema Validation', () => {
  describe('CreateExpenseSchema', () => {
    it('should accept valid expense', () => {
      const result = CreateExpenseSchema.safeParse({
        description: 'Dinner',
        amount: 100.50,
        category: 'food',
        splits: [
          { userId: '550e8400-e29b-41d4-a716-446655440000', amount: 50.25 },
          { userId: '550e8400-e29b-41d4-a716-446655440001', amount: 50.25 },
        ],
      });
      expect(result.success).toBe(true);
    });

    it('should reject empty description', () => {
      const result = CreateExpenseSchema.safeParse({
        description: '',
        amount: 50,
        splits: [{ userId: '550e8400-e29b-41d4-a716-446655440000', amount: 50 }],
      });
      expect(result.success).toBe(false);
    });

    it('should reject negative amount', () => {
      const result = CreateExpenseSchema.safeParse({
        description: 'Test',
        amount: -10,
        splits: [{ userId: '550e8400-e29b-41d4-a716-446655440000', amount: -10 }],
      });
      expect(result.success).toBe(false);
    });

    it('should reject when splits dont sum to amount', () => {
      const result = CreateExpenseSchema.safeParse({
        description: 'Test',
        amount: 100,
        splits: [
          { userId: '550e8400-e29b-41d4-a716-446655440000', amount: 30 },
          { userId: '550e8400-e29b-41d4-a716-446655440001', amount: 30 },
        ],
      });
      expect(result.success).toBe(false);
    });

    it('should reject empty splits', () => {
      const result = CreateExpenseSchema.safeParse({
        description: 'Test',
        amount: 100,
        splits: [],
      });
      expect(result.success).toBe(false);
    });

    it('should default category to general', () => {
      const result = CreateExpenseSchema.safeParse({
        description: 'Test',
        amount: 50,
        splits: [{ userId: '550e8400-e29b-41d4-a716-446655440000', amount: 50 }],
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.category).toBe('general');
      }
    });

    it('should reject non-uuid userId in splits', () => {
      const result = CreateExpenseSchema.safeParse({
        description: 'Test',
        amount: 50,
        splits: [{ userId: 'not-a-uuid', amount: 50 }],
      });
      expect(result.success).toBe(false);
    });
  });

  describe('UpdateExpenseSchema', () => {
    it('should accept partial updates', () => {
      const result = UpdateExpenseSchema.safeParse({ description: 'Updated' });
      expect(result.success).toBe(true);
    });

    it('should accept empty object', () => {
      const result = UpdateExpenseSchema.safeParse({});
      expect(result.success).toBe(true);
    });

    it('should reject negative amount', () => {
      const result = UpdateExpenseSchema.safeParse({ amount: -10 });
      expect(result.success).toBe(false);
    });

    it('should reject mismatched splits and amount', () => {
      const result = UpdateExpenseSchema.safeParse({
        amount: 100,
        splits: [{ userId: '550e8400-e29b-41d4-a716-446655440000', amount: 50 }],
      });
      expect(result.success).toBe(false);
    });
  });

  describe('CreateGroupSchema', () => {
    it('should accept valid group', () => {
      const result = CreateGroupSchema.safeParse({ name: 'Trip Group', description: 'Fun trip' });
      expect(result.success).toBe(true);
    });

    it('should reject empty name', () => {
      const result = CreateGroupSchema.safeParse({ name: '' });
      expect(result.success).toBe(false);
    });

    it('should default currency to INR', () => {
      const result = CreateGroupSchema.safeParse({ name: 'Test' });
      expect(result.success).toBe(true);
      if (result.success) expect(result.data.currency).toBe('INR');
    });

    it('should reject name exceeding max length', () => {
      const result = CreateGroupSchema.safeParse({ name: 'A'.repeat(256) });
      expect(result.success).toBe(false);
    });

    it('should reject invalid currency length', () => {
      const result = CreateGroupSchema.safeParse({ name: 'Test', currency: 'USDD' });
      expect(result.success).toBe(false);
    });
  });

  describe('AddMemberSchema', () => {
    it('should accept valid email', () => {
      const result = AddMemberSchema.safeParse({ email: 'test@example.com' });
      expect(result.success).toBe(true);
    });

    it('should reject invalid email', () => {
      const result = AddMemberSchema.safeParse({ email: 'not-an-email' });
      expect(result.success).toBe(false);
    });
  });

  describe('SearchUsersSchema', () => {
    it('should accept valid query', () => {
      const result = SearchUsersSchema.safeParse({ q: 'john' });
      expect(result.success).toBe(true);
    });

    it('should reject empty query', () => {
      const result = SearchUsersSchema.safeParse({ q: '' });
      expect(result.success).toBe(false);
    });
  });

  describe('ExpenseQuerySchema', () => {
    it('should default page and limit', () => {
      const result = ExpenseQuerySchema.safeParse({});
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(1);
        expect(result.data.limit).toBe(20);
      }
    });

    it('should coerce string numbers', () => {
      const result = ExpenseQuerySchema.safeParse({ page: '3', limit: '50' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(3);
        expect(result.data.limit).toBe(50);
      }
    });

    it('should reject limit over 100', () => {
      const result = ExpenseQuerySchema.safeParse({ limit: '200' });
      expect(result.success).toBe(false);
    });
  });
});
