import { minCashflow, NetBalance } from '../minCashflow';
import { naiveSettlement } from '../naive';

function generateRandomBalances(n: number): NetBalance[] {
  const balances: NetBalance[] = [];
  let sum = 0;
  for (let i = 0; i < n - 1; i++) {
    const val = Math.round((Math.random() - 0.5) * 1000 * 100) / 100;
    balances.push({ userId: `user-${i}`, balance: val });
    sum += val;
  }
  balances.push({ userId: `user-${n - 1}`, balance: -Math.round(sum * 100) / 100 });
  return balances;
}

function generateExpenseBasedBalances(members: number, expenses: number): NetBalance[] {
  const users = Array.from({ length: members }, (_, i) => `user-${i}`);
  const balancesMap = new Map<string, number>();
  users.forEach((u) => balancesMap.set(u, 0));

  for (let e = 0; e < expenses; e++) {
    const payer = users[Math.floor(Math.random() * members)];
    const splitCount = Math.min(Math.floor(Math.random() * members) + 2, members);
    const amount = Math.round((Math.random() * 500 + 10) * 100) / 100;
    const perPerson = Math.round((amount / splitCount) * 100) / 100;

    // Payer gets credit
    balancesMap.set(payer, (balancesMap.get(payer) || 0) + amount);

    // Random split members
    const splitMembers = [...users].sort(() => Math.random() - 0.5).slice(0, splitCount);
    for (const m of splitMembers) {
      balancesMap.set(m, (balancesMap.get(m) || 0) - perPerson);
    }
  }

  return users.map((u) => ({
    userId: u,
    balance: Math.round((balancesMap.get(u) || 0) * 100) / 100,
  }));
}

describe('Algorithm Benchmark', () => {
  describe('Correctness', () => {
    it('both algorithms should produce correct net effects', () => {
      for (let run = 0; run < 20; run++) {
        const n = Math.floor(Math.random() * 16) + 10; // 10-25 members
        const balances = generateRandomBalances(n);

        const optimized = minCashflow(balances);
        const naive = naiveSettlement(balances);

        // Verify optimized correctness
        const optEffect = new Map<string, number>();
        for (const t of optimized) {
          optEffect.set(t.from, (optEffect.get(t.from) || 0) - t.amount);
          optEffect.set(t.to, (optEffect.get(t.to) || 0) + t.amount);
        }

        // Verify naive correctness
        const naiveEffect = new Map<string, number>();
        for (const t of naive) {
          naiveEffect.set(t.from, (naiveEffect.get(t.from) || 0) - t.amount);
          naiveEffect.set(t.to, (naiveEffect.get(t.to) || 0) + t.amount);
        }

        for (const b of balances) {
          if (Math.abs(b.balance) > 0.01) {
            expect(optEffect.get(b.userId) || 0).toBeCloseTo(b.balance, 0);
            expect(naiveEffect.get(b.userId) || 0).toBeCloseTo(b.balance, 0);
          }
        }
      }
    });
  });

  describe('Transaction Reduction', () => {
    it('minCashflow should produce >=60% fewer transactions than naive on average', () => {
      let totalNaive = 0;
      let totalOptimized = 0;
      const runs = 100;

      for (let run = 0; run < runs; run++) {
        const members = Math.floor(Math.random() * 16) + 10; // 10-25
        const expenses = Math.floor(Math.random() * 151) + 50; // 50-200
        const balances = generateExpenseBasedBalances(members, expenses);

        const naive = naiveSettlement(balances);
        const optimized = minCashflow(balances);

        totalNaive += naive.length;
        totalOptimized += optimized.length;
      }

      const reductionPercent = ((totalNaive - totalOptimized) / totalNaive) * 100;
      console.log(`Average reduction: ${reductionPercent.toFixed(1)}%`);
      console.log(`Naive total: ${totalNaive}, Optimized total: ${totalOptimized}`);
      expect(reductionPercent).toBeGreaterThanOrEqual(60);
    });
  });

  describe('Performance', () => {
    it('minCashflow should process 25-member group in <15ms', () => {
      const balances = generateExpenseBasedBalances(25, 200);

      const start = performance.now();
      for (let i = 0; i < 100; i++) {
        minCashflow(balances);
      }
      const elapsed = (performance.now() - start) / 100;

      console.log(`Average time for 25-member group: ${elapsed.toFixed(3)}ms`);
      expect(elapsed).toBeLessThan(15);
    });
  });

  describe('Edge Cases', () => {
    it('should handle single member', () => {
      expect(minCashflow([{ userId: 'A', balance: 0 }])).toEqual([]);
      expect(naiveSettlement([{ userId: 'A', balance: 0 }])).toEqual([]);
    });

    it('should handle two members', () => {
      const balances = [
        { userId: 'A', balance: -100 },
        { userId: 'B', balance: 100 },
      ];
      expect(minCashflow(balances)).toHaveLength(1);
      expect(naiveSettlement(balances)).toHaveLength(1);
    });

    it('should handle already settled (all zeros)', () => {
      const balances = [
        { userId: 'A', balance: 0 },
        { userId: 'B', balance: 0 },
        { userId: 'C', balance: 0 },
      ];
      expect(minCashflow(balances)).toEqual([]);
      expect(naiveSettlement(balances)).toEqual([]);
    });

    it('should handle all expenses by one person', () => {
      const balances = [
        { userId: 'A', balance: 500 },
        { userId: 'B', balance: -100 },
        { userId: 'C', balance: -100 },
        { userId: 'D', balance: -100 },
        { userId: 'E', balance: -100 },
        { userId: 'F', balance: -100 },
      ];
      const result = minCashflow(balances);
      expect(result).toHaveLength(5); // n-1 = 5
      const totalToA = result.reduce((s, t) => (t.to === 'A' ? s + t.amount : s), 0);
      expect(totalToA).toBeCloseTo(500, 1);
    });

    it('should handle equal splits', () => {
      const balances = [
        { userId: 'A', balance: -50 },
        { userId: 'B', balance: -50 },
        { userId: 'C', balance: 50 },
        { userId: 'D', balance: 50 },
      ];
      const result = minCashflow(balances);
      expect(result.length).toBeLessThanOrEqual(3);
    });
  });
});
