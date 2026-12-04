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
  accessPolicy: AccessPolicy;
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
  verifiedAt?: string;
  createdAt?: string;
}

export interface PublicArtifactDetail extends PublicArtifactSummary {
  files: ArtifactFile[];
}

export async function verifyConfirmationCode(code: string): Promise<VerifyCodeResult> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw = await apiFetch<any>('/verification/check', {
    method: 'POST',
    body: JSON.stringify({ code: code.trim().toUpperCase() }),
  });

  // Normalisasi bentuk respons dari backend agar kompatibel dengan UI
  const isObjectCode = raw.code && typeof raw.code === 'object';
  const codeValue = isObjectCode ? raw.code.code : raw.code;
  const codeStatus: 'ACTIVE' | 'REVOKED' =
    isObjectCode
      ? raw.code.status
      : raw.result === 'REVOKED'
      ? 'REVOKED'
      : 'ACTIVE';

  return {
    valid: typeof raw.valid === 'boolean' ? raw.valid : raw.result === 'VALID',
    code: {
      code: codeValue,
      status: codeStatus,
      createdAt:
        (isObjectCode ? raw.code.createdAt : raw.issuedAt || raw.createdAt) ||
        raw.submission?.verifiedAt ||
        new Date().toISOString(),
      revokedAt: (isObjectCode ? raw.code.revokedAt : raw.revokedAt) ?? null,
      revokeReason:
        (isObjectCode ? raw.code.revokeReason : raw.reason ?? raw.revokeReason) ?? null,
    },
    submission: raw.submission,
  };
}

export async function revokeConfirmationCode(code: string, reason: string) {
  return apiFetch(`/verification/${encodeURIComponent(code.trim().toUpperCase())}/revoke`, {
    method: 'PATCH',
    body: JSON.stringify({ reason }),
  });
}

export async function fetchPublicArtifacts(params?: {
  q?: string;
  year?: string;
  keyword?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
}) {
  const query = new URLSearchParams();
  if (params?.q) query.set('q', params.q);
  if (params?.year) query.set('year', params.year);
  if (params?.keyword) query.set('keyword', params.keyword);
  if (params?.sort) query.set('sort', params.sort);
  if (params?.page) query.set('page', String(params.page));
  if (params?.pageSize) query.set('pageSize', String(params.pageSize));
  const qs = query.toString();
  return apiFetch<{
    items: PublicArtifactSummary[];
    total: number;
    page: number;
    pageSize: number;
  }>(`/artifacts${qs ? `?${qs}` : ''}`);
}

export async function fetchPublicArtifactDetail(id: string) {
  return apiFetch<PublicArtifactDetail>(`/artifacts/${id}`);
}

export async function downloadPublicArtifactFile(artifactId: string, fileId: string) {
  return apiFetch<{ url: string; fileName: string; expiresAt: string }>(
    `/artifacts/${artifactId}/files/${fileId}/download`
  );
}