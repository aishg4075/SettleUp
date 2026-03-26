import { Link } from 'react-router-dom';
import { Group } from '../../types';

interface GroupCardProps {
  group: Group;
}

export function GroupCard({ group }: GroupCardProps) {
  return (
    <Link
      to={`/groups/${group.id}`}
      className="block rounded-lg bg-white p-6 shadow hover:shadow-md transition-shadow"
    >
      <h3 className="text-lg font-semibold text-gray-900">{group.name}</h3>
      {group.description && (
        <p className="mt-1 text-sm text-gray-500 line-clamp-2">{group.description}</p>
      )}
      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="text-gray-500">
          {group.member_count} member{group.member_count !== 1 ? 's' : ''}
        </span>
        <span className="text-gray-400">{group.currency}</span>
      </div>
    </Link>
  );
}
