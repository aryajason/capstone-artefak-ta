// The fixed names from the database schema in docs/plan.md. Never invent new ones.
export type Role = 'STUDENT' | 'ADMIN' | 'FACULTY_ADMIN'
export type SubmissionStatus = 'DRAFT' | 'SUBMITTED' | 'NEED_REVISION' | 'VERIFIED' | 'REVOKED'
export type AccessPolicy = 'PUBLIC' | 'INTERNAL' | 'PRIVATE'

// How the UI shows each name. SUBMITTED is shown as "In Review".
export const roleLabels: Record<Role, string> = {
  STUDENT: 'Student',
  ADMIN: 'Admin',
  FACULTY_ADMIN: 'Faculty admin',
}

export const submissionStatusLabels: Record<SubmissionStatus, string> = {
  DRAFT: 'Draft',
  SUBMITTED: 'In Review',
  NEED_REVISION: 'Need Revision',
  VERIFIED: 'Verified',
  REVOKED: 'Revoked',
}

// A logged-in user: the User table from docs/plan.md without passwordHash and createdAt.
// Check this against docs/api.md once it exists.
export type User = {
  id: string
  email: string
  name: string
  role: Role
  studentNumber: string | null // NIM, students only
  programme: string | null
}
