import { z } from 'zod';

export const SearchUsersSchema = z.object({
  q: z.string().min(1).max(255),
});

export const UpdateUserSchema = z.object({
  displayName: z.string().min(1).max(255).optional(),
  avatarUrl: z.string().url().optional(),
});

export const UserIdParamSchema = z.object({
  id: z.string().uuid(),
});
