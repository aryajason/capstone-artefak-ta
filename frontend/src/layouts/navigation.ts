import { Clock, Database, FileText, LayoutGrid, ShieldCheck, Upload } from 'lucide-react'
import type { NavItem } from '../components/Sidebar.tsx'
import type { Role } from '../types/index.ts'

// The sidebar menu for each role. Add or rename menu links here.
export const navigation: Record<Role, { workspaceLabel: string; items: NavItem[] }> = {
  STUDENT: {
    workspaceLabel: 'Student Workspace',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutGrid },
      { to: '/submissions', label: 'My Submissions', icon: FileText },
      { to: '/upload', label: 'Upload Artifact', icon: Upload },
      { to: '/repository', label: 'Repository', icon: Database },
    ],
  },
  ADMIN: {
    workspaceLabel: 'Admin Workspace',
    items: [
      // `end`: /admin/submissions starts with /admin, but shouldn't highlight Dashboard
      { to: '/admin', label: 'Dashboard', icon: LayoutGrid, end: true },
      { to: '/admin/submissions', label: 'Submissions', icon: FileText },
      { to: '/admin/audit-logs', label: 'Audit Logs', icon: Clock },
      { to: '/repository', label: 'Repository', icon: Database },
    ],
  },
  FACULTY_ADMIN: {
    workspaceLabel: 'Faculty Admin Workspace',
    items: [
      { to: '/faculty', label: 'Dashboard', icon: LayoutGrid, end: true },
      { to: '/faculty/verify', label: 'Check Code', icon: ShieldCheck },
    ],
  },
}
