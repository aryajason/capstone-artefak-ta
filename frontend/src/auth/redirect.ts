import type { Role } from '../types/index.ts'

// The page each role lands on after logging in.
export const homePaths: Record<Role, string> = {
  STUDENT: '/dashboard',
  ADMIN: '/admin',
  FACULTY_ADMIN: '/faculty',
}

// The login address that remembers the page someone wanted, e.g. /login?from=%2Fadmin%2Fsubmissions
export function loginPathFrom({ pathname, search }: { pathname: string; search: string }): string {
  return `/login?from=${encodeURIComponent(pathname + search)}`
}

// Where to go after logging in: the page from ?from=..., or else the role's home page.
// Only addresses inside this app are accepted, so a link like /login?from=https://evil.example
// can't send someone to another website. Login pages are refused too, to avoid a redirect loop.
export function pathAfterLogin(role: Role, searchParams: URLSearchParams): string {
  const from = searchParams.get('from')
  const isInsideApp = from?.startsWith('/') && !from.startsWith('//') && !from.startsWith('/\\')
  const isLoginPage = from?.startsWith('/login') || from?.startsWith('/forgot-password')
  return from && isInsideApp && !isLoginPage ? from : homePaths[role]
}
