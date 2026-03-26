import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { ExpenseList } from '../components/expenses/ExpenseList';
import { AddExpenseModal } from '../components/expenses/AddExpenseModal';
import { AddMemberModal } from '../components/groups/AddMemberModal';
import { BalanceSummary } from '../components/settlements/BalanceSummary';
import { SettlementPlan } from '../components/settlements/SettlementPlan';
import { SettlementComparison } from '../components/settlements/SettlementComparison';
import { useSocket } from '../hooks/useSocket';
import * as groupsApi from '../api/groups';
import * as expensesApi from '../api/expenses';
import * as settlementsApi from '../api/settlements';
import { Group, GroupMember, Expense, Balance, Settlement, SettlementComparison as ComparisonType } from '../types';

type Tab = 'expenses' | 'balances' | 'settle';

export function GroupDetail() {
  const { id } = useParams<{ id: string }>();
  const { joinGroup, leaveGroup, socket } = useSocket();
  const [tab, setTab] = useState<Tab>('expenses');
  const [group, setGroup] = useState<(Group & { members: GroupMember[] }) | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [balances, setBalances] = useState<Balance[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [comparison, setComparison] = useState<ComparisonType | null>(null);
  const [loading, setLoading] = useState(true);
  const [expensesLoading, setExpensesLoading] = useState(false);
  const [comparisonLoading, setComparisonLoading] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showMemberModal, setShowMemberModal] = useState(false);

  const fetchGroup = useCallback(async () => {
    if (!id) return;
    try {
      const data = await groupsApi.getGroup(id);
      setGroup(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchExpenses = useCallback(async () => {
    if (!id) return;
    setExpensesLoading(true);
    try {
      const { expenses: data } = await expensesApi.getExpenses(id);
      setExpenses(data);
    } catch (err) {
      console.error(err);
    } finally {
      setExpensesLoading(false);
    }
  }, [id]);

  const fetchBalances = useCallback(async () => {
    if (!id) return;
    try {
      const data = await settlementsApi.getBalances(id);
      setBalances(data);
    } catch (err) {
      console.error(err);
    }
  }, [id]);

  const fetchSettlements = useCallback(async () => {
    if (!id) return;
    try {
      const data = await settlementsApi.getSettlements(id);
      setSettlements(data);
    } catch (err) {
      console.error(err);
    }
  }, [id]);

  const fetchComparison = useCallback(async () => {
    if (!id) return;
    setComparisonLoading(true);
    try {
      const data = await settlementsApi.getComparison(id);
      setComparison(data);
    } catch (err) {
      console.error(err);
    } finally {
      setComparisonLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchGroup();
    fetchExpenses();
  }, [fetchGroup, fetchExpenses]);

  useEffect(() => {
    if (tab === 'balances') fetchBalances();
    if (tab === 'settle') {
      fetchSettlements();
      fetchComparison();
    }
  }, [tab, fetchBalances, fetchSettlements, fetchComparison]);

  // WebSocket
  useEffect(() => {
    if (!id) return;
    joinGroup(id);
    return () => leaveGroup(id);
  }, [id, joinGroup, leaveGroup]);

  useEffect(() => {
    if (!socket) return;
    const onExpenseCreated = () => {
      fetchExpenses();
      fetchBalances();
    };
    socket.on('expense:created', onExpenseCreated);
    socket.on('expense:updated', onExpenseCreated);
    socket.on('expense:deleted', onExpenseCreated);
    socket.on('settlement:completed', () => {
      fetchBalances();
      fetchSettlements();
    });
    socket.on('member:added', fetchGroup);
    socket.on('member:removed', fetchGroup);
    return () => {
      socket.off('expense:created', onExpenseCreated);
      socket.off('expense:updated', onExpenseCreated);
      socket.off('expense:deleted', onExpenseCreated);
      socket.off('settlement:completed');
      socket.off('member:added', fetchGroup);
      socket.off('member:removed', fetchGroup);
    };
  }, [socket, fetchExpenses, fetchBalances, fetchSettlements, fetchGroup]);

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
        </div>
      </Layout>
    );
  }

  if (!group) {
    return (
      <Layout>
        <p className="text-center text-gray-500">Group not found.</p>
        <Link to="/dashboard" className="block text-center text-emerald-600 mt-4">Back to Dashboard</Link>
      </Layout>
    );
  }

  const tabClasses = (t: Tab) =>
    `px-4 py-2 text-sm font-medium rounded-t-md ${
      tab === t ? 'bg-white text-emerald-600 border-b-2 border-emerald-600' : 'text-gray-500 hover:text-gray-700'
    }`;

  return (
    <Layout>
      <div className="mb-6">
        <Link to="/dashboard" className="text-sm text-emerald-600 hover:underline">Back to groups</Link>
        <div className="flex items-center justify-between mt-2">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{group.name}</h1>
            {group.description && <p className="text-gray-500">{group.description}</p>}
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowMemberModal(true)} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50">
              Add Member
            </button>
            <button onClick={() => setShowExpenseModal(true)} className="rounded-md bg-emerald-600 px-3 py-1.5 text-sm text-white hover:bg-emerald-700">
              Add Expense
            </button>
          </div>
        </div>
        <div className="mt-2 flex gap-2">
          {group.members?.map((m) => (
            <span key={m.user_id} className="inline-block rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">
              {m.display_name}
            </span>
          ))}
        </div>
      </div>

      <div className="flex gap-1 border-b border-gray-200 mb-4">
        <button className={tabClasses('expenses')} onClick={() => setTab('expenses')}>Expenses</button>
        <button className={tabClasses('balances')} onClick={() => setTab('balances')}>Balances</button>
        <button className={tabClasses('settle')} onClick={() => setTab('settle')}>Settle Up</button>
      </div>

      {tab === 'expenses' && <ExpenseList expenses={expenses} loading={expensesLoading} />}
      {tab === 'balances' && <BalanceSummary balances={balances} />}
      {tab === 'settle' && (
        <div className="space-y-6">
          <SettlementPlan settlements={settlements} />
          <SettlementComparison comparison={comparison} loading={comparisonLoading} />
        </div>
      )}

      {showExpenseModal && group.members && (
        <AddExpenseModal
          groupId={group.id}
          members={group.members}
          onClose={() => setShowExpenseModal(false)}
          onAdded={() => { fetchExpenses(); fetchBalances(); }}
        />
      )}
      {showMemberModal && (
        <AddMemberModal
          groupId={group.id}
          onClose={() => setShowMemberModal(false)}
          onAdded={fetchGroup}
        />
      )}
    </Layout>
  );
}
