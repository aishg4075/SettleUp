import { z } from 'zod';

export const CreateGroupSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  currency: z.string().length(3).default('INR'),
});

export const UpdateGroupSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().max(1000).optional(),
  currency: z.string().length(3).optional(),
});

export const GroupIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const AddMemberSchema = z.object({
  email: z.string().email(),
});

export const RemoveMemberParamSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
});
