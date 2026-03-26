import { NetBalance, Transaction } from './minCashflow';

/**
 * Naive Settlement Algorithm
 *
 * Generates pairwise transactions between every debtor-creditor pair.
 * Each debtor pays a proportional share to each creditor individually.
 * Does NOT consolidate or optimize — produces O(n^2) transactions.
 * Used as a baseline for benchmarking against the optimized algorithm.
 */
export function naiveSettlement(balances: NetBalance[]): Transaction[] {
  const EPSILON = 0.001;
  const transactions: Transaction[] = [];

  const creditors: NetBalance[] = [];
  const debtors: NetBalance[] = [];

  for (const b of balances) {
    if (b.balance > EPSILON) {
      creditors.push({ ...b });
    } else if (b.balance < -EPSILON) {
      debtors.push({ ...b });
    }
  }

  // Total debt in the system
  const totalDebt = debtors.reduce((sum, d) => sum + Math.abs(d.balance), 0);
  if (totalDebt < EPSILON) return transactions;

  // Each debtor pays proportionally to each creditor
  // This creates one transaction per debtor-creditor pair
  for (const debtor of debtors) {
    const debtorAmount = Math.abs(debtor.balance);
    for (const creditor of creditors) {
      // Proportional share: this debtor's share of what this creditor is owed
      const proportion = creditor.balance / totalDebt;
      const amount = Math.round(debtorAmount * proportion * 100) / 100;

      if (amount > EPSILON) {
        transactions.push({
          from: debtor.userId,
          to: creditor.userId,
          amount,
        });
      }
    }
  }

  return transactions;
}
