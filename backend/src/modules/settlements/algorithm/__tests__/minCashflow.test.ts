import { minCashflow, NetBalance } from '../minCashflow';

describe('minCashflow', () => {
  it('should return empty array for empty input', () => {
    expect(minCashflow([])).toEqual([]);
  });

  it('should return empty array when all balances are zero', () => {
    const balances: NetBalance[] = [
      { userId: 'A', balance: 0 },
      { userId: 'B', balance: 0 },
    ];
    expect(minCashflow(balances)).toEqual([]);
  });

  it('should handle two people with one transaction', () => {
    const balances: NetBalance[] = [
      { userId: 'A', balance: -50 },
      { userId: 'B', balance: 50 },
    ];
    const result = minCashflow(balances);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ from: 'A', to: 'B', amount: 50 });
  });

  it('should handle three people correctly', () => {
    // A owes 100, B is owed 60, C is owed 40
    const balances: NetBalance[] = [
      { userId: 'A', balance: -100 },
      { userId: 'B', balance: 60 },
      { userId: 'C', balance: 40 },
    ];
    const result = minCashflow(balances);
    expect(result).toHaveLength(2);

    // Verify total transfers are correct
    const netEffect = new Map<string, number>();
    for (const t of result) {
      netEffect.set(t.from, (netEffect.get(t.from) || 0) - t.amount);
      netEffect.set(t.to, (netEffect.get(t.to) || 0) + t.amount);
    }
    expect(netEffect.get('A')).toBeCloseTo(-100, 1);
    expect(netEffect.get('B')).toBeCloseTo(60, 1);
    expect(netEffect.get('C')).toBeCloseTo(40, 1);
  });

  it('should produce at most n-1 transactions for n participants', () => {
    const n = 10;
    const balances: NetBalance[] = [];
    let total = 0;
    for (let i = 0; i < n - 1; i++) {
      const amt = Math.floor(Math.random() * 100) + 1;
      balances.push({ userId: `U${i}`, balance: -amt });
      total += amt;
    }
    balances.push({ userId: `U${n - 1}`, balance: total });

    const result = minCashflow(balances);
    expect(result.length).toBeLessThanOrEqual(n - 1);
  });

  it('should handle all expenses paid by one person', () => {
    const balances: NetBalance[] = [
      { userId: 'A', balance: 300 },
      { userId: 'B', balance: -100 },
      { userId: 'C', balance: -100 },
      { userId: 'D', balance: -100 },
    ];
    const result = minCashflow(balances);
    expect(result).toHaveLength(3);

    const totalToA = result.filter((t) => t.to === 'A').reduce((s, t) => s + t.amount, 0);
    expect(totalToA).toBeCloseTo(300, 1);
  });

  it('should handle equal opposite balances', () => {
    const balances: NetBalance[] = [
      { userId: 'A', balance: -25 },
      { userId: 'B', balance: 25 },
      { userId: 'C', balance: -75 },
      { userId: 'D', balance: 75 },
    ];
    const result = minCashflow(balances);
    expect(result.length).toBeLessThanOrEqual(3);

    // Verify correctness
    const netEffect = new Map<string, number>();
    for (const t of result) {
      netEffect.set(t.from, (netEffect.get(t.from) || 0) - t.amount);
      netEffect.set(t.to, (netEffect.get(t.to) || 0) + t.amount);
    }
    for (const b of balances) {
      if (Math.abs(b.balance) > 0.01) {
        expect(netEffect.get(b.userId)).toBeCloseTo(b.balance, 1);
      }
    }
  });

  it('should produce all positive amounts', () => {
    const balances: NetBalance[] = [
      { userId: 'A', balance: -100 },
      { userId: 'B', balance: -50 },
      { userId: 'C', balance: 150 },
    ];
    const result = minCashflow(balances);
    for (const t of result) {
      expect(t.amount).toBeGreaterThan(0);
    }
  });

  it('should handle single person (no transactions needed)', () => {
    const balances: NetBalance[] = [{ userId: 'A', balance: 0 }];
    expect(minCashflow(balances)).toEqual([]);
  });

  it('should correctly settle a 25-member group', () => {
    const n = 25;
    const balances: NetBalance[] = [];
    let sum = 0;
    for (let i = 0; i < n - 1; i++) {
      const val = (Math.random() - 0.5) * 200;
      balances.push({ userId: `user-${i}`, balance: val });
      sum += val;
    }
    balances.push({ userId: `user-${n - 1}`, balance: -sum });

    const result = minCashflow(balances);
    expect(result.length).toBeLessThanOrEqual(n - 1);

    // Verify net effects
    const netEffect = new Map<string, number>();
    for (const t of result) {
      netEffect.set(t.from, (netEffect.get(t.from) || 0) - t.amount);
      netEffect.set(t.to, (netEffect.get(t.to) || 0) + t.amount);
    }
    for (const b of balances) {
      if (Math.abs(b.balance) > 0.01) {
        expect(netEffect.get(b.userId) || 0).toBeCloseTo(b.balance, 0);
      }
    }
  });
});
