import React, { useState } from 'react';
import { GroupMember } from '../../types';
import * as expensesApi from '../../api/expenses';

interface Props {
  groupId: string;
  members: GroupMember[];
  onClose: () => void;
  onAdded: () => void;
}

export function AddExpenseModal({ groupId, members, onClose, onAdded }: Props) {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('general');
  const [splitType, setSplitType] = useState<'equal' | 'custom'>('equal');
  const [selectedMembers, setSelectedMembers] = useState<Set<string>>(
    new Set(members.map((m) => m.user_id)),
  );
  const [customSplits, setCustomSplits] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleToggleMember = (userId: string) => {
    const next = new Set(selectedMembers);
    if (next.has(userId)) next.delete(userId);
    else next.add(userId);
    setSelectedMembers(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const total = parseFloat(amount);
    if (!description.trim() || isNaN(total) || total <= 0) return;

    let splits: { userId: string; amount: number }[];

    if (splitType === 'equal') {
      const perPerson = Math.round((total / selectedMembers.size) * 100) / 100;
      const memberIds = Array.from(selectedMembers);
      splits = memberIds.map((userId, i) => ({
        userId,
        amount: i === memberIds.length - 1 ? Math.round((total - perPerson * (memberIds.length - 1)) * 100) / 100 : perPerson,
      }));
    } else {
      splits = Array.from(selectedMembers).map((userId) => ({
        userId,
        amount: parseFloat(customSplits[userId] || '0'),
      }));
    }

    setLoading(true);
    setError('');
    try {
      await expensesApi.createExpense(groupId, { description: description.trim(), amount: total, category, splits });
      onAdded();
      onClose();
    } catch (err) {
      const msg = (err as { response?: { data?: { error?: string } } }).response?.data?.error;
      setError(msg || 'Failed to add expense');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 overflow-y-auto py-8">
      <div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold">Add Expense</h2>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Amount</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-emerald-500 focus:outline-none"
              >
                <option value="general">General</option>
                <option value="food">Food</option>
                <option value="transport">Transport</option>
                <option value="accommodation">Accommodation</option>
                <option value="entertainment">Entertainment</option>
                <option value="utilities">Utilities</option>
              </select>
            </div>
          </div>
          <div>
            <div className="flex gap-4 mb-2">
              <label className="flex items-center gap-1 text-sm">
                <input type="radio" checked={splitType === 'equal'} onChange={() => setSplitType('equal')} />
                Equal split
              </label>
              <label className="flex items-center gap-1 text-sm">
                <input type="radio" checked={splitType === 'custom'} onChange={() => setSplitType('custom')} />
                Custom split
              </label>
            </div>
            <div className="max-h-48 overflow-y-auto space-y-2">
              {members.map((m) => (
                <div key={m.user_id} className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={selectedMembers.has(m.user_id)}
                      onChange={() => handleToggleMember(m.user_id)}
                    />
                    {m.display_name}
                  </label>
                  {splitType === 'custom' && selectedMembers.has(m.user_id) && (
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={customSplits[m.user_id] || ''}
                      onChange={(e) => setCustomSplits({ ...customSplits, [m.user_id]: e.target.value })}
                      className="w-24 rounded-md border border-gray-300 px-2 py-1 text-sm"
                      placeholder="0.00"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className="rounded-md px-4 py-2 text-sm text-gray-600 hover:bg-gray-100">
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-md bg-emerald-600 px-4 py-2 text-sm text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {loading ? 'Adding...' : 'Add Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
