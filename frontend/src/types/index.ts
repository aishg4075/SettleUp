export interface User {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface Group {
  id: string;
  name: string;
  description: string | null;
  created_by: string;
  currency: string;
  member_count: number;
  created_at: string;
  members?: GroupMember[];
}

export interface GroupMember {
  user_id: string;
  display_name: string;
  email: string;
  avatar_url: string | null;
  role: string;
  joined_at: string;
}

export interface Expense {
  id: string;
  group_id: string;
  paid_by: string;
  paid_by_name: string;
  description: string;
  amount: string;
  category: string;
  created_at: string;
  splits: ExpenseSplit[];
}

export interface ExpenseSplit {
  id: string;
  expense_id: string;
  user_id: string;
  amount: string;
  display_name: string;
  email: string;
}

export interface Balance {
  group_id: string;
  user_id: string;
  display_name: string;
  total_paid: string;
  total_owed: string;
  net_balance: string;
}

export interface Settlement {
  from: string;
  to: string;
  amount: number;
  from_name: string;
  to_name: string;
}

export interface SettlementComparison {
  naive: { transactions: Settlement[]; count: number };
  optimized: { transactions: Settlement[]; count: number };
  reductionPercent: number;
}
