import { Expense } from '../../types';
import { ExpenseItem } from './ExpenseItem';

interface Props {
  expenses: Expense[];
  loading: boolean;
}

export function ExpenseList({ expenses, loading }: Props) {
  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
      </div>
    );
  }

  if (expenses.length === 0) {
    return (
      <div className="rounded-lg bg-white p-8 text-center text-gray-500 shadow-sm">
        No expenses yet. Add one to get started!
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {expenses.map((expense) => (
        <ExpenseItem key={expense.id} expense={expense} />
      ))}
    </div>
  );
}
