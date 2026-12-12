export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export type UserRole = 'STUDENT' | 'ADMIN' | 'FACULTY_ADMIN';

export interface User {
  id: string;
  email: string;
  name: string | null;
  role: UserRole;
  studentNumber: string | null;
  programme: string | null;
  profileComplete: boolean;
}

export class ApiError extends Error {
  status: number;
  code: string;
  details: Record<string, unknown> | null;

  constructor(status: number, code: string, message: string, details: Record<string, unknown> | null = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
}

export function setToken(token: string): void {
  localStorage.setItem('token', token);
  // Simpan juga ke cookie jika dibutuhkan untuk pengecekan cepat
  document.cookie = `token=${token}; path=/; max-age=28800`; // 8 jam sesuai masa berlaku JWT backend
}

export function clearToken(): void {
  localStorage.removeItem('token');
  document.cookie = 'token=; path=/; max-age=0';
  document.cookie = 'userRole=; path=/; max-age=0';
}

export async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers || {});

  if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  // Handle 204 No Content (misalnya saat DELETE file)
  if (res.status === 204) {
    return undefined as T;
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const errObj = data?.error;
    throw new ApiError(
      res.status,
      errObj?.code || 'UNKNOWN_ERROR',
      errObj?.message || 'Terjadi kesalahan pada server.',
      errObj?.details || null
    );
  }

  return data as T;
}