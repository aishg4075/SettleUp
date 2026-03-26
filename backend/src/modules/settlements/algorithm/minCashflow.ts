export interface NetBalance {
  userId: string;
  balance: number;
}

export interface Transaction {
  from: string;
  to: string;
  amount: number;
}

/**
 * Minimum Cashflow Algorithm
 *
 * Computes the minimum number of transactions needed to settle all debts.
 * Uses a greedy two-pointer approach:
 * 1. Separate into creditors (positive) and debtors (negative)
 * 2. Sort creditors descending, debtors by absolute value descending
 * 3. Match largest creditor with largest debtor
 * 4. Produces at most (n-1) transactions for n participants
 */
export function minCashflow(balances: NetBalance[]): Transaction[] {
  const EPSILON = 0.001;
  const transactions: Transaction[] = [];

  // Filter out zero balances
  const creditors: NetBalance[] = [];
  const debtors: NetBalance[] = [];

  for (const b of balances) {
    if (b.balance > EPSILON) {
      creditors.push({ ...b });
    } else if (b.balance < -EPSILON) {
      debtors.push({ ...b });
    }
  }

  // Sort creditors descending by balance
  creditors.sort((a, b) => b.balance - a.balance);
  // Sort debtors ascending (most negative first)
  debtors.sort((a, b) => a.balance - b.balance);

  let ci = 0;
  let di = 0;

  while (ci < creditors.length && di < debtors.length) {
    const creditor = creditors[ci];
    const debtor = debtors[di];
    const transferAmount = Math.min(creditor.balance, Math.abs(debtor.balance));

    if (transferAmount > EPSILON) {
      transactions.push({
        from: debtor.userId,
        to: creditor.userId,
        amount: Math.round(transferAmount * 100) / 100,
      });
    }

    creditor.balance -= transferAmount;
    debtor.balance += transferAmount;

    if (creditor.balance < EPSILON) ci++;
    if (debtor.balance > -EPSILON) di++;
  }

  return transactions;
}
