import { API_URL, ApiError, apiFetch, getToken } from './api';

export type SubmissionStatus = 'DRAFT' | 'SUBMITTED' | 'NEED_REVISION' | 'VERIFIED' | 'REVOKED';
export type AccessPolicy = 'PUBLIC' | 'INTERNAL' | 'PRIVATE';
export type FileKind = 'DOCUMENT' | 'DATASET' | 'SOURCE_CODE' | 'OTHER';

export interface ArtifactFile {
  id: string;
  kind: FileKind;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  checksum: string | null;
  uploadedAt: string;
}

export interface SubmissionSummary {
  id: string;
  title: string;
  year: number;
  advisor: string;
  status: SubmissionStatus;
  accessPolicy: AccessPolicy;
  fileCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SubmissionDetail {
  id: string;
  title: string;
  abstract: string | null;
  keywords: string[];
  year: number;
  advisor: string;
  status: SubmissionStatus;
  accessPolicy: AccessPolicy;
  revisionNote: string | null;
  student: {
    id: string;
    name: string;
    email: string;
    studentNumber: string;
    programme: string;
  };
  files: ArtifactFile[];
  confirmationCode: {
    code: string;
    status: 'ACTIVE' | 'REVOKED';
    createdAt: string;
    revokedAt: string | null;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export function getStatusBadge(status: SubmissionStatus) {
  switch (status) {
    case 'VERIFIED':
      return { label: 'Verified', style: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 'SUBMITTED':
      return { label: 'In Review', style: 'bg-amber-50 text-amber-700 border-amber-200' };
    case 'NEED_REVISION':
      return { label: 'Need Revision', style: 'bg-orange-50 text-orange-700 border-orange-200' };
    case 'REVOKED':
      return { label: 'Revoked', style: 'bg-rose-50 text-rose-700 border-rose-200' };
    case 'DRAFT':
    default:
      return { label: 'Draft', style: 'bg-gray-100 text-gray-700 border-gray-200' };
  }
}

export function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export async function fetchMySubmissions(params?: { status?: string; q?: string }) {
  const query = new URLSearchParams();
  if (params?.status) query.set('status', params.status);
  if (params?.q) query.set('q', params.q);
  const qs = query.toString();
  return apiFetch<{ items: SubmissionSummary[] }>(`/submissions/me${qs ? `?${qs}` : ''}`);
}

export async function fetchSubmissionDetail(id: string) {
  return apiFetch<SubmissionDetail>(`/submissions/${id}`);
}

// Backend mengirim isi file-nya langsung (bukan link), jadi file diambil dengan token lalu disimpan oleh browser.
// Caranya sama seperti handleDownloadAttachment di app/admin/submissions/[id]/page.tsx.
export async function downloadSubmissionFile(submissionId: string, fileId: string, fileName: string) {
  const token = getToken();
  const res = await fetch(`${API_URL}/submissions/${submissionId}/files/${fileId}/download`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!res.ok) {
    const errJson = await res.json().catch(() => null);
    throw new ApiError(
      res.status,
      errJson?.error?.code || 'UNKNOWN_ERROR',
      errJson?.error?.message || 'Download failed.'
    );
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}