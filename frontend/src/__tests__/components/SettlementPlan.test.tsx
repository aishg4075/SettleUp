import { render, screen } from '@testing-library/react';
import { SettlementPlan } from '../../components/settlements/SettlementPlan';
import { Settlement } from '../../types';

describe('SettlementPlan', () => {
  it('shows all settled message when empty', () => {
    render(<SettlementPlan settlements={[]} />);
    expect(screen.getByText('All settled up!')).toBeInTheDocument();
  });

  it('renders settlement transaction with names and amount', () => {
    const settlements: Settlement[] = [
      { from: 'u1', to: 'u2', from_name: 'Alice', to_name: 'Bob', amount: 75.5 },
    ];
    render(<SettlementPlan settlements={settlements} />);
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.getByText('75.50')).toBeInTheDocument();
    expect(screen.getByText(/1 transaction/)).toBeInTheDocument();
  });

  it('shows correct plural for multiple transactions', () => {
    const settlements: Settlement[] = [
      { from: 'u1', to: 'u2', from_name: 'Alice', to_name: 'Bob', amount: 50 },
      { from: 'u3', to: 'u2', from_name: 'Carol', to_name: 'Bob', amount: 30 },
    ];
    render(<SettlementPlan settlements={settlements} />);
    expect(screen.getByText(/2 transactions/)).toBeInTheDocument();
  });
});
