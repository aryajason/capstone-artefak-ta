import { apiFetch } from './api';
import { SubmissionStatus, AccessPolicy } from './submissions';

export interface AdminStats {
  total: number;
  byStatus: {
    DRAFT: number;
    SUBMITTED: number;
    NEED_REVISION: number;
    VERIFIED: number;
    REVOKED: number;
  };
}

export interface AdminSubmissionSummary {
  id: string;
  title: string;
  year: number;
  advisor: string;
  status: SubmissionStatus;
  accessPolicy: AccessPolicy;
  fileCount: number;
  student: {
    id: string;
    name: string;
    studentNumber: string;
    programme: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogItem {
  id: string;
  action: 'STATUS_CHANGE' | 'METADATA_EDIT' | 'CODE_CHECKED' | 'CODE_REVOKED';
  oldStatus: SubmissionStatus | null;
  newStatus: SubmissionStatus | null;
  details: Record<string, unknown> | null;
  actor: {
    id: string;
    name: string;
    role: string;
  } | null;
  submission: {
    id: string;
    title: string;
  } | null;
  createdAt: string;
}

export async function fetchAdminStats() {
  return apiFetch<AdminStats>('/admin/stats');
}

export async function fetchAdminSubmissions(params?: {
  status?: string;
  q?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set('status', params.status);
  if (params?.q) query.set('q', params.q);
  if (params?.sort) query.set('sort', params.sort);
  if (params?.page) query.set('page', String(params.page));
  if (params?.pageSize) query.set('pageSize', String(params.pageSize));
  const qs = query.toString();
  return apiFetch<{
    items: AdminSubmissionSummary[];
    total: number;
    page: number;
    pageSize: number;
  }>(`/admin/submissions${qs ? `?${qs}` : ''}`);
}

export async function verifySubmission(id: string) {
  return apiFetch<{
    submission: {
      status: SubmissionStatus;
      confirmationCode?: { code: string; status: string } | null;
    };
    confirmationCode?: { code: string; status: string };
    emailSent: boolean;
  }>(`/submissions/${id}/verify`, {
    method: 'PATCH',
  });
}

export async function requestSubmissionRevision(id: string, revisionNote: string) {
  return apiFetch(`/submissions/${id}/request-revision`, {
    method: 'PATCH',
    body: JSON.stringify({ revisionNote }),
  });
}

export async function fetchAdminAuditLogs(params?: {
  submissionId?: string;
  action?: string;
  page?: number;
  pageSize?: number;
}) {
  const query = new URLSearchParams();
  if (params?.submissionId) query.set('submissionId', params.submissionId);
  if (params?.action) query.set('action', params.action);
  if (params?.page) query.set('page', String(params.page));
  if (params?.pageSize) query.set('pageSize', String(params.pageSize));
  const qs = query.toString();
  return apiFetch<{
    items: AuditLogItem[];
    total: number;
    page: number;
    pageSize: number;
  }>(`/admin/audit-logs${qs ? `?${qs}` : ''}`);
}