import '../../setup';
import { createTestUser, createTestGroup, addTestMember } from '../../setup';
import * as groupsService from '../../../src/modules/groups/groups.service';

describe('GroupsService', () => {
  describe('createGroup', () => {
    it('should create a group and add creator as admin', async () => {
      const { user } = await createTestUser();
      const group = await groupsService.createGroup('Test Group', user.id, 'Description');
      expect(group.name).toBe('Test Group');
      expect(group.created_by).toBe(user.id);

      const members = await groupsService.getGroupMembers(group.id);
      expect(members).toHaveLength(1);
      expect(members[0].role).toBe('admin');
    });
  });

  describe('getUserGroups', () => {
    it('should return groups for user', async () => {
      const { user } = await createTestUser();
      await groupsService.createGroup('Group A', user.id);
      await groupsService.createGroup('Group B', user.id);

      const groups = await groupsService.getUserGroups(user.id);
      expect(groups.length).toBeGreaterThanOrEqual(2);
    });

    it('should not return groups user is not a member of', async () => {
      const { user: user1 } = await createTestUser();
      const { user: user2 } = await createTestUser();
      await groupsService.createGroup('Private', user1.id);

      const groups = await groupsService.getUserGroups(user2.id);
      const privateGroup = groups.find((g) => g.name === 'Private' && g.created_by === user1.id);
      expect(privateGroup).toBeUndefined();
    });
  });

  describe('addMember', () => {
    it('should add member by email', async () => {
      const { user: admin } = await createTestUser();
      const { user: member } = await createTestUser();
      const group = await groupsService.createGroup('Add Member Group', admin.id);

      const result = await groupsService.addMember(group.id, member.email, admin.id);
      expect(result.email).toBe(member.email);
      expect(result.role).toBe('member');
    });

    it('should throw for duplicate member', async () => {
      const { user: admin } = await createTestUser();
      const { user: member } = await createTestUser();
      const group = await groupsService.createGroup('Dup Group', admin.id);
      await groupsService.addMember(group.id, member.email, admin.id);

      await expect(groupsService.addMember(group.id, member.email, admin.id)).rejects.toThrow('already a member');
    });
  });

  describe('isMember', () => {
    it('should return true for member', async () => {
      const { user } = await createTestUser();
      const group = await createTestGroup(user.id);
      expect(await groupsService.isMember(group.id, user.id)).toBe(true);
    });

    it('should return false for non-member', async () => {
      const { user: admin } = await createTestUser();
      const { user: outsider } = await createTestUser();
      const group = await createTestGroup(admin.id);
      expect(await groupsService.isMember(group.id, outsider.id)).toBe(false);
    });
  });

  describe('assertAdmin', () => {
    it('should throw for non-admin member', async () => {
      const { user: admin } = await createTestUser();
      const { user: member } = await createTestUser();
      const group = await createTestGroup(admin.id);
      await addTestMember(group.id, member.id);

      await expect(groupsService.assertAdmin(group.id, member.id)).rejects.toThrow('Admin access required');
    });

    it('should pass for admin', async () => {
      const { user } = await createTestUser();
      const group = await createTestGroup(user.id);
      await expect(groupsService.assertAdmin(group.id, user.id)).resolves.toBeUndefined();
    });
  });

  describe('removeMember', () => {
    it('should remove member as admin', async () => {
      const { user: admin } = await createTestUser();
      const { user: member } = await createTestUser();
      const group = await createTestGroup(admin.id);
      await addTestMember(group.id, member.id);

      await groupsService.removeMember(group.id, member.id, admin.id);
      expect(await groupsService.isMember(group.id, member.id)).toBe(false);
    });

    it('should not allow self-removal', async () => {
      const { user } = await createTestUser();
      const group = await createTestGroup(user.id);
      await expect(groupsService.removeMember(group.id, user.id, user.id)).rejects.toThrow('Cannot remove yourself');
    });
  });

  describe('updateGroup', () => {
    it('should update group name as admin', async () => {
      const { user } = await createTestUser();
      const group = await groupsService.createGroup('Before Update', user.id);
      const updated = await groupsService.updateGroup(group.id, user.id, { name: 'After Update' });
      expect(updated.name).toBe('After Update');
    });

    it('should return unchanged group when no fields provided', async () => {
      const { user } = await createTestUser();
      const group = await groupsService.createGroup('NoUpdate Group', user.id);
      const result = await groupsService.updateGroup(group.id, user.id, {});
      expect(result.name).toBe('NoUpdate Group');
    });

    it('should throw for non-admin', async () => {
      const { user: admin } = await createTestUser();
      const { user: member } = await createTestUser();
      const group = await groupsService.createGroup('Admin Only', admin.id);
      await addTestMember(group.id, member.id);
      await expect(groupsService.updateGroup(group.id, member.id, { name: 'Nope' })).rejects.toThrow('Admin access required');
    });

    it('should update description', async () => {
      const { user } = await createTestUser();
      const group = await groupsService.createGroup('Desc Test', user.id, 'Old desc');
      const updated = await groupsService.updateGroup(group.id, user.id, { description: 'New desc' });
      expect(updated.description).toBe('New desc');
    });
  });

  describe('deleteGroup', () => {
    it('should delete group as admin', async () => {
      const { user } = await createTestUser();
      const group = await groupsService.createGroup('Delete Test', user.id);
      await groupsService.deleteGroup(group.id, user.id);

      const found = await groupsService.getGroupById(group.id);
      expect(found).toBeNull();
    });

    it('should throw for non-admin', async () => {
      const { user: admin } = await createTestUser();
      const { user: member } = await createTestUser();
      const group = await groupsService.createGroup('No Delete', admin.id);
      await addTestMember(group.id, member.id);

      await expect(groupsService.deleteGroup(group.id, member.id)).rejects.toThrow('Admin access required');
    });
  });
});
