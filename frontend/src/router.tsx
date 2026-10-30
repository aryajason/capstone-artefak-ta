import { createBrowserRouter } from 'react-router'

import HomeRedirect from './auth/HomeRedirect.tsx'
import AppLayout from './layouts/AppLayout.tsx'
import AuthLayout from './layouts/AuthLayout.tsx'
import RepositoryLayout from './layouts/RepositoryLayout.tsx'
import type { RouteHandle } from './layouts/useRouteHandle.ts'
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

// Small helpers so the route list below reads clearly (and TypeScript catches typos in role names).
const onlyFor = (role: RouteHandle['role']): RouteHandle => ({ role })
const titled = (title: string): RouteHandle => ({ title })

// Every page in the app and its address. Routes come from the pages checklist in docs/plan.md.
// A route without a `path` groups the routes inside it under a layout or a role check.
export const router = createBrowserRouter([
  { path: '/', element: <HomeRedirect /> },

  // Anyone: login screens
  {
    element: <AuthLayout />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
    ],
  },

  // Logged-in users only. AppLayout sends logged-out visitors to /login and shows the 403 page
  // when someone opens a group meant for another role.
  {
    element: <AppLayout />,
    children: [
      {
        handle: onlyFor('STUDENT'),
        children: [
          { path: '/dashboard', element: <StudentDashboardPage />, handle: titled('Dashboard') },
          { path: '/upload', element: <UploadPage />, handle: titled('Upload Artifact') },
          { path: '/submissions', element: <MySubmissionsPage />, handle: titled('My Submissions') },
          { path: '/submissions/:id', element: <SubmissionDetailPage />, handle: titled('Submission Detail') },
        ],
      },
      {
        handle: onlyFor('ADMIN'),
        children: [
          { path: '/admin', element: <AdminDashboardPage />, handle: titled('Dashboard') },
          { path: '/admin/submissions', element: <SubmissionQueuePage />, handle: titled('Submissions') },
          { path: '/admin/submissions/:id', element: <ReviewSubmissionPage />, handle: titled('Review Submission') },
          { path: '/admin/audit-logs', element: <AuditLogPage />, handle: titled('Audit Logs') },
        ],
      },
      {
        handle: onlyFor('FACULTY_ADMIN'),
        children: [
          { path: '/faculty', element: <FacultyDashboardPage />, handle: titled('Dashboard') },
          { path: '/faculty/verify', element: <CheckCodePage />, handle: titled('Check Code') },
        ],
      },
    ],
  },

  // Anyone, logged in or not: sidebar layout when logged in, public header for visitors
  {
    element: <RepositoryLayout />,
    children: [
      { path: '/repository', element: <RepositoryPage />, handle: titled('Repository') },
      { path: '/repository/:id', element: <ArtifactDetailPage />, handle: titled('Artifact Detail') },
    ],
  },

  { path: '*', element: <NotFoundPage /> },
])
