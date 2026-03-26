import { render, screen } from '@testing-library/react';
import { SettlementComparison } from '../../components/settlements/SettlementComparison';

describe('SettlementComparison', () => {
  it('shows loading spinner when loading', () => {
    const { container } = render(<SettlementComparison comparison={null} loading={true} />);
    expect(container.querySelector('.animate-spin')).toBeTruthy();
  });

  it('renders nothing when comparison is null and not loading', () => {
    const { container } = render(<SettlementComparison comparison={null} loading={false} />);
    expect(container.innerHTML).toBe('');
  });

  it('renders comparison data with reduction percent', () => {
    const comparison = {
      naive: { transactions: [], count: 8 },
      optimized: { transactions: [], count: 3 },
      reductionPercent: 63,
    };
    render(<SettlementComparison comparison={comparison} loading={false} />);
    expect(screen.getByText('8')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('63% fewer transactions')).toBeInTheDocument();
  });
});
