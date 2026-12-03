import type { Prisma } from '@prisma/client';

// The only User columns the API ever returns; `passwordHash` is deliberately absent (NFR-SEC-03).
export const publicUserSelect = {
  id: true,
  email: true,
  fullName: true,
  role: true,
  studentIdNumber: true,
  createdAt: true
} satisfies Prisma.UserSelect;
