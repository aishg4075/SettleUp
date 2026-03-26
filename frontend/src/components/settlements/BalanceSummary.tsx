import { Balance } from '../../types';

interface Props {
  balances: Balance[];
}

export function BalanceSummary({ balances }: Props) {
  if (balances.length === 0) {
    return <p className="text-center text-gray-500 py-4">No balances to show.</p>;
  }

  return (
    <div className="space-y-3">
      {balances.map((b) => {
        const net = parseFloat(b.net_balance);
        const isPositive = net > 0.01;
        const isNegative = net < -0.01;

        return (
          <div
            key={b.user_id}
            className="flex items-center justify-between rounded-lg bg-white p-4 shadow-sm"
          >
            <span className="font-medium text-gray-900">{b.display_name}</span>
            <div className="text-right">
              <span
                className={`text-lg font-semibold ${
                  isPositive ? 'text-emerald-600' : isNegative ? 'text-red-600' : 'text-gray-500'
                }`}
              >
                {isPositive ? '+' : ''}
                {net.toFixed(2)}
              </span>
              <p className="text-xs text-gray-400">
                {isPositive ? 'gets back' : isNegative ? 'owes' : 'settled'}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
