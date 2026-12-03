import { ApplicationStatus } from '@prisma/client';

// Status rules from docs/API.md §2.5, kept in one place so services and DTOs agree.
export const STUDENT_SETTABLE_STATUSES = [
  ApplicationStatus.DRAFT,
  ApplicationStatus.APPLIED,
  ApplicationStatus.INTERVIEWING,
  ApplicationStatus.OFFERED
] as const;

export const LOCKED_STATUSES: readonly ApplicationStatus[] = [ApplicationStatus.APPROVED, ApplicationStatus.REJECTED];

export const DELETABLE_STATUSES: readonly ApplicationStatus[] = [ApplicationStatus.DRAFT, ApplicationStatus.APPLIED];

export const REVIEWABLE_STATUSES: ApplicationStatus[] = [
  ApplicationStatus.APPLIED,
  ApplicationStatus.INTERVIEWING,
  ApplicationStatus.OFFERED
];
