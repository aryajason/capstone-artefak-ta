import { apiFetch } from './api';
import { AccessPolicy, ArtifactFile, SubmissionStatus } from './submissions';

export interface VerifyCodeResult {
  valid: boolean;
  code: {
    code: string;
    status: 'ACTIVE' | 'REVOKED';
    createdAt: string;
    revokedAt: string | null;
    revokeReason: string | null;
  };
  submission: {
    id: string;
    title: string;
    year: number;
    advisor: string;
    status: SubmissionStatus;
    accessPolicy: AccessPolicy;
    student: {
      name: string;
      studentNumber: string;
      programme: string;
    };
    files: Array<{
      id: string;
      kind: string;
      fileName: string;
      sizeBytes: number;
      checksum: string | null;
    }>;
  };
}

export interface PublicArtifactSummary {
  id: string;
  title: string;
  abstract: string | null;
  keywords: string[];
  year: number;
  advisor: string;
  accessPolicy: 'PUBLIC' | 'INTERNAL';
  student: {
    name: string;
    programme: string;
  };
  files: Array<{
    id: string;
    kind: string;
    fileName: string;
    sizeBytes: number;
    checksum: string | null;
  }>;
  verifiedAt: string;
}

export interface PublicArtifactDetail extends PublicArtifactSummary {
  files: ArtifactFile[];
}

export async function verifyConfirmationCode(code: string) {
  return apiFetch<VerifyCodeResult>(`/verify/${encodeURIComponent(code.trim().toUpperCase())}`);
}

export async function revokeConfirmationCode(code: string, reason: string) {
  return apiFetch(`/verify/${encodeURIComponent(code.trim().toUpperCase())}/revoke`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export async function fetchPublicArtifacts(params?: {
  q?: string;
  year?: string;
  keyword?: string;
  page?: number;
  pageSize?: number;
}) {
  const query = new URLSearchParams();
  if (params?.q) query.set('q', params.q);
  if (params?.year) query.set('year', params.year);
  if (params?.keyword) query.set('keyword', params.keyword);
  if (params?.page) query.set('page', String(params.page));
  if (params?.pageSize) query.set('pageSize', String(params.pageSize));
  const qs = query.toString();
  return apiFetch<{
    items: PublicArtifactSummary[];
    total: number;
    page: number;
    pageSize: number;
  }>(`/repository/artifacts${qs ? `?${qs}` : ''}`);
}

export async function fetchPublicArtifactDetail(id: string) {
  return apiFetch<PublicArtifactDetail>(`/repository/artifacts/${id}`);
}

export async function downloadPublicArtifactFile(artifactId: string, fileId: string) {
  return apiFetch<{ url: string; fileName: string; expiresAt: string }>(
    `/repository/artifacts/${artifactId}/files/${fileId}/download`
  );
}