import { Settlement } from '../../types';

interface Props {
  settlements: Settlement[];
}

export function SettlementPlan({ settlements }: Props) {
  if (settlements.length === 0) {
    return <p className="text-center text-gray-500 py-4">All settled up!</p>;
  }

  return (
    <div className="space-y-3">
      <h3 className="font-semibold text-gray-900">Optimized Settlement Plan</h3>
      <p className="text-sm text-gray-500">
        Only {settlements.length} transaction{settlements.length !== 1 ? 's' : ''} needed:
      </p>
      {settlements.map((s, i) => (
        <div key={i} className="flex items-center gap-3 rounded-lg bg-white p-4 shadow-sm">
          <span className="font-medium text-red-600">{s.from_name}</span>
          <span className="text-gray-400">pays</span>
          <span className="font-medium text-emerald-600">{s.to_name}</span>
          <span className="ml-auto text-lg font-semibold">{s.amount.toFixed(2)}</span>
        </div>
      ))}
    </div>
  );
}
