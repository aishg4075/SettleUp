import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GroupCard } from '../../components/groups/GroupCard';
import { Group } from '../../types';

const mockGroup: Group = {
  id: '1',
  name: 'Goa Trip',
  description: 'Weekend getaway',
  created_by: 'user-1',
  currency: 'INR',
  member_count: 3,
  created_at: '2024-01-01',
};

describe('GroupCard', () => {
  it('renders group name and description', () => {
    render(
      <MemoryRouter>
        <GroupCard group={mockGroup} />
      </MemoryRouter>,
    );
    expect(screen.getByText('Goa Trip')).toBeInTheDocument();
    expect(screen.getByText('Weekend getaway')).toBeInTheDocument();
  });

  it('renders member count with correct plural', () => {
    render(
      <MemoryRouter>
        <GroupCard group={mockGroup} />
      </MemoryRouter>,
    );
    expect(screen.getByText('3 members')).toBeInTheDocument();

    const singleMemberGroup = { ...mockGroup, member_count: 1 };
    const { unmount } = render(
      <MemoryRouter>
        <GroupCard group={singleMemberGroup} />
      </MemoryRouter>,
    );
    expect(screen.getByText('1 member')).toBeInTheDocument();
    unmount();
  });

  it('links to group detail page', () => {
    render(
      <MemoryRouter>
        <GroupCard group={mockGroup} />
      </MemoryRouter>,
    );
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/groups/1');
  });
});
