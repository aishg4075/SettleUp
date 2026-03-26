import { render, screen } from '@testing-library/react';
import { BalanceSummary } from '../../components/settlements/BalanceSummary';
import { Balance } from '../../types';

describe('BalanceSummary', () => {
  it('shows empty state when no balances', () => {
    render(<BalanceSummary balances={[]} />);
    expect(screen.getByText('No balances to show.')).toBeInTheDocument();
  });

  it('renders positive balance with gets back label', () => {
    const balances: Balance[] = [
      { group_id: 'g1', user_id: 'u1', display_name: 'Alice', total_paid: '200', total_owed: '100', net_balance: '100.00' },
    ];
    render(<BalanceSummary balances={balances} />);
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('+100.00')).toBeInTheDocument();
    expect(screen.getByText('gets back')).toBeInTheDocument();
  });

  it('renders negative balance with owes label', () => {
    const balances: Balance[] = [
      { group_id: 'g1', user_id: 'u2', display_name: 'Bob', total_paid: '50', total_owed: '150', net_balance: '-100.00' },
    ];
    render(<BalanceSummary balances={balances} />);
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.getByText('-100.00')).toBeInTheDocument();
    expect(screen.getByText('owes')).toBeInTheDocument();
  });
});
