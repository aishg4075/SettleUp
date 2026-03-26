import { render, screen } from '@testing-library/react';
import { ExpenseItem } from '../../components/expenses/ExpenseItem';
import { Expense } from '../../types';

const mockExpense: Expense = {
  id: 'exp-1',
  group_id: 'grp-1',
  paid_by: 'user-1',
  paid_by_name: 'Alice',
  description: 'Dinner at beach shack',
  amount: '2400.50',
  category: 'food',
  created_at: '2024-01-01',
  splits: [
    { id: 's1', expense_id: 'exp-1', user_id: 'user-1', amount: '800.17', display_name: 'Alice', email: 'alice@test.com' },
    { id: 's2', expense_id: 'exp-1', user_id: 'user-2', amount: '800.17', display_name: 'Bob', email: 'bob@test.com' },
    { id: 's3', expense_id: 'exp-1', user_id: 'user-3', amount: '800.16', display_name: 'Carol', email: 'carol@test.com' },
  ],
};

describe('ExpenseItem', () => {
  it('renders expense description and amount', () => {
    render(<ExpenseItem expense={mockExpense} />);
    expect(screen.getByText('Dinner at beach shack')).toBeInTheDocument();
    expect(screen.getByText('2400.50')).toBeInTheDocument();
  });

  it('displays payer name', () => {
    render(<ExpenseItem expense={mockExpense} />);
    expect(screen.getByText(/Alice/)).toBeInTheDocument();
  });

  it('shows split count and category', () => {
    render(<ExpenseItem expense={mockExpense} />);
    expect(screen.getByText('Split among 3 members')).toBeInTheDocument();
    expect(screen.getByText('food')).toBeInTheDocument();
  });
});
