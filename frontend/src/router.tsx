import { createBrowserRouter, Navigate } from 'react-router'

import ForgotPasswordPage from './pages/auth/ForgotPasswordPage.tsx'
import LoginPage from './pages/auth/LoginPage.tsx'
import StudentDashboardPage from './pages/student/StudentDashboardPage.tsx'
import UploadPage from './pages/student/UploadPage.tsx'
import MySubmissionsPage from './pages/student/MySubmissionsPage.tsx'
import SubmissionDetailPage from './pages/student/SubmissionDetailPage.tsx'
import AdminDashboardPage from './pages/admin/AdminDashboardPage.tsx'
import SubmissionQueuePage from './pages/admin/SubmissionQueuePage.tsx'
import ReviewSubmissionPage from './pages/admin/ReviewSubmissionPage.tsx'
import AuditLogPage from './pages/admin/AuditLogPage.tsx'
import FacultyDashboardPage from './pages/faculty/FacultyDashboardPage.tsx'
import CheckCodePage from './pages/faculty/CheckCodePage.tsx'
import RepositoryPage from './pages/public/RepositoryPage.tsx'
import ArtifactDetailPage from './pages/public/ArtifactDetailPage.tsx'
import NotFoundPage from './pages/errors/NotFoundPage.tsx'

// Every page in the app and its address. Routes come from the pages checklist in docs/plan.md.
// Role layouts and "wrong role" (403) checks get added in Step 4.
export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/login" replace /> },

  // Anyone
  { path: '/login', element: <LoginPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },

  // Student
  { path: '/dashboard', element: <StudentDashboardPage /> },
  { path: '/upload', element: <UploadPage /> },
  { path: '/submissions', element: <MySubmissionsPage /> },
  { path: '/submissions/:id', element: <SubmissionDetailPage /> },

  // Admin
  { path: '/admin', element: <AdminDashboardPage /> },
  { path: '/admin/submissions', element: <SubmissionQueuePage /> },
  { path: '/admin/submissions/:id', element: <ReviewSubmissionPage /> },
  { path: '/admin/audit-logs', element: <AuditLogPage /> },

  // Faculty admin
  { path: '/faculty', element: <FacultyDashboardPage /> },
  { path: '/faculty/verify', element: <CheckCodePage /> },

  // Visitor (no login)
  { path: '/repository', element: <RepositoryPage /> },
  { path: '/repository/:id', element: <ArtifactDetailPage /> },

  { path: '*', element: <NotFoundPage /> },
])
