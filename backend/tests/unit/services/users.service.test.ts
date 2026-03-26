import '../../setup';
import { createTestUser } from '../../setup';
import * as usersService from '../../../src/modules/users/users.service';

describe('UsersService', () => {
  describe('searchUsers', () => {
    it('should find users by email substring', async () => {
      const unique = `searchable-${Date.now()}`;
      const { user } = await createTestUser({ email: `${unique}@example.com` });
      const results = await usersService.searchUsers(unique);
      expect(results.length).toBeGreaterThanOrEqual(1);
      expect(results.some((u) => u.id === user.id)).toBe(true);
    });

    it('should find users by display name substring', async () => {
      const unique = `UniqueName${Date.now()}`;
      const { user } = await createTestUser({ displayName: unique });
      const results = await usersService.searchUsers(unique);
      expect(results.some((u) => u.id === user.id)).toBe(true);
    });

    it('should return empty array for no matches', async () => {
      const results = await usersService.searchUsers('nonexistent-gibberish-zzzzqqqq');
      expect(results).toEqual([]);
    });
  });

  describe('getUserById', () => {
    it('should return user when found', async () => {
      const { user } = await createTestUser();
      const found = await usersService.getUserById(user.id);
      expect(found).not.toBeNull();
      expect(found!.id).toBe(user.id);
    });

    it('should return null for non-existent id', async () => {
      const result = await usersService.getUserById('00000000-0000-0000-0000-000000000000');
      expect(result).toBeNull();
    });
  });

  describe('getUserByEmail', () => {
    it('should return user by email', async () => {
      const email = `byemail-${Date.now()}@test.com`;
      await createTestUser({ email });
      const found = await usersService.getUserByEmail(email);
      expect(found).not.toBeNull();
      expect(found!.email).toBe(email);
    });

    it('should return null for non-existent email', async () => {
      const result = await usersService.getUserByEmail('does-not-exist@nowhere.com');
      expect(result).toBeNull();
    });
  });

  describe('updateUser', () => {
    it('should update displayName', async () => {
      const { user } = await createTestUser({ displayName: 'Before' });
      const updated = await usersService.updateUser(user.id, { displayName: 'After' });
      expect(updated).not.toBeNull();
      expect(updated!.display_name).toBe('After');
    });

    it('should return unchanged user when no fields provided', async () => {
      const { user } = await createTestUser({ displayName: 'NoChange' });
      const updated = await usersService.updateUser(user.id, {});
      expect(updated).not.toBeNull();
      expect(updated!.display_name).toBe('NoChange');
    });

    it('should return null for non-existent user', async () => {
      const result = await usersService.updateUser('00000000-0000-0000-0000-000000000000', {
        displayName: 'Ghost',
      });
      expect(result).toBeNull();
    });
  });
});
