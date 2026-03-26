import { useState } from 'react';
import { Layout } from '../components/Layout';
import { GroupCard } from '../components/groups/GroupCard';
import { CreateGroupModal } from '../components/groups/CreateGroupModal';
import { useGroups } from '../hooks/useGroups';

export function Dashboard() {
  const { groups, loading, error, refetch } = useGroups();
  const [showCreateModal, setShowCreateModal] = useState(false);

  return (
    <Layout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">My Groups</h1>
        <button
          onClick={() => setShowCreateModal(true)}
          className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
        >
          Create Group
        </button>
      </div>

      {loading && (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
        </div>
      )}

      {error && <p className="text-center text-red-600">{error}</p>}

      {!loading && groups.length === 0 && (
        <div className="rounded-lg bg-white p-12 text-center shadow-sm">
          <p className="text-gray-500">No groups yet. Create one to start splitting expenses!</p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((group) => (
          <GroupCard key={group.id} group={group} />
        ))}
      </div>

      {showCreateModal && (
        <CreateGroupModal
          onClose={() => setShowCreateModal(false)}
          onCreated={refetch}
        />
      )}
    </Layout>
  );
}
