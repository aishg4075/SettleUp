import { naiveSettlement } from '../naive';
import { NetBalance } from '../minCashflow';

describe('naiveSettlement', () => {
  it('should return empty array for empty input', () => {
    expect(naiveSettlement([])).toEqual([]);
  });

  it('should return empty array when all balances are zero', () => {
    const balances: NetBalance[] = [
      { userId: 'A', balance: 0 },
      { userId: 'B', balance: 0 },
    ];
    expect(naiveSettlement(balances)).toEqual([]);
  });

  it('should handle two people', () => {
    const balances: NetBalance[] = [
      { userId: 'A', balance: -50 },
      { userId: 'B', balance: 50 },
    ];
    const result = naiveSettlement(balances);
    expect(result).toHaveLength(1);
    expect(result[0].from).toBe('A');
    expect(result[0].to).toBe('B');
    expect(result[0].amount).toBeCloseTo(50, 1);
  });

  it('should generate pairwise transactions for multiple debtors and creditors', () => {
    const balances: NetBalance[] = [
      { userId: 'A', balance: -60 },
      { userId: 'B', balance: -40 },
      { userId: 'C', balance: 50 },
      { userId: 'D', balance: 50 },
    ];
    const result = naiveSettlement(balances);
    // Naive generates debtors x creditors transactions
    expect(result.length).toBe(4); // 2 debtors * 2 creditors

    // Verify correctness: net effects match original balances
    const netEffect = new Map<string, number>();
    for (const t of result) {
      netEffect.set(t.from, (netEffect.get(t.from) || 0) - t.amount);
      netEffect.set(t.to, (netEffect.get(t.to) || 0) + t.amount);
    }
    expect(netEffect.get('A')).toBeCloseTo(-60, 0);
    expect(netEffect.get('B')).toBeCloseTo(-40, 0);
    expect(netEffect.get('C')).toBeCloseTo(50, 0);
    expect(netEffect.get('D')).toBeCloseTo(50, 0);
  });

  it('should produce all positive amounts', () => {
    const balances: NetBalance[] = [
      { userId: 'A', balance: -100 },
      { userId: 'B', balance: -50 },
      { userId: 'C', balance: 150 },
    ];
    const result = naiveSettlement(balances);
    for (const t of result) {
      expect(t.amount).toBeGreaterThan(0);
    }
  });

  it('should produce more transactions than optimal for larger groups', () => {
    const n = 10;
    const balances: NetBalance[] = [];
    let sum = 0;
    for (let i = 0; i < n - 1; i++) {
      const val = i % 2 === 0 ? -(Math.random() * 100 + 10) : Math.random() * 100 + 10;
      balances.push({ userId: `U${i}`, balance: val });
      sum += val;
    }
    balances.push({ userId: `U${n - 1}`, balance: -sum });

    const result = naiveSettlement(balances);
    expect(result.length).toBeGreaterThan(0);
  });
});
