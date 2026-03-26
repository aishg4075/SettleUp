import { SettlementComparison as ComparisonType } from '../../types';

interface Props {
  comparison: ComparisonType | null;
  loading: boolean;
}

export function SettlementComparison({ comparison, loading }: Props) {
  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
      </div>
    );
  }

  if (!comparison) return null;

  return (
    <div className="rounded-lg bg-white p-6 shadow-sm">
      <h3 className="font-semibold text-gray-900 mb-4">Algorithm Comparison</h3>
      <div className="grid grid-cols-2 gap-6">
        <div className="text-center">
          <p className="text-sm text-gray-500">Naive Approach</p>
          <p className="text-3xl font-bold text-red-600">{comparison.naive.count}</p>
          <p className="text-sm text-gray-400">transactions</p>
        </div>
        <div className="text-center">
          <p className="text-sm text-gray-500">Optimized</p>
          <p className="text-3xl font-bold text-emerald-600">{comparison.optimized.count}</p>
          <p className="text-sm text-gray-400">transactions</p>
        </div>
      </div>
      <div className="mt-4 text-center">
        <div className="inline-block rounded-full bg-emerald-100 px-4 py-2">
          <span className="text-lg font-bold text-emerald-700">
            {comparison.reductionPercent}% fewer transactions
          </span>
        </div>
      </div>
    </div>
  );
}
