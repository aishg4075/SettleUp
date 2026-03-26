import { Expense } from '../../types';

interface Props {
  expense: Expense;
}

export function ExpenseItem({ expense }: Props) {
  const amount = parseFloat(expense.amount);

  return (
    <div className="flex items-center justify-between rounded-lg bg-white p-4 shadow-sm">
      <div>
        <p className="font-medium text-gray-900">{expense.description}</p>
        <p className="text-sm text-gray-500">
          Paid by <span className="font-medium">{expense.paid_by_name}</span>
        </p>
        <p className="text-xs text-gray-400">
          Split among {expense.splits.length} member{expense.splits.length !== 1 ? 's' : ''}
        </p>
      </div>
      <div className="text-right">
        <p className="text-lg font-semibold text-gray-900">
          {amount.toFixed(2)}
        </p>
        <span className="inline-block rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
          {expense.category}
        </span>
      </div>
    </div>
  );
}
