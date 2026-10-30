import { LogOut, type LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router'
import { roleLabels, type User } from '../types/index.ts'
import Avatar from './Avatar.tsx'
import BrandMark from './BrandMark.tsx'

// One link in the sidebar menu.
export type NavItem = {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean // true = only highlight on exactly this address, not on pages below it
}

type SidebarProps = {
  workspaceLabel: string // e.g. "Student Workspace"
  items: NavItem[]
  user: User
  onLogout: () => void
}

// The dark menu on the left. On phones it shrinks to icons only.
export default function Sidebar({ workspaceLabel, items, user, onLogout }: SidebarProps) {
  return (
    <aside className="sticky top-0 flex h-screen w-20 shrink-0 flex-col justify-between bg-sidebar p-4 text-sidebar-text-active md:w-64 md:p-6">
      <div>
        <div className="mb-8 flex justify-center md:justify-start">
          <BrandMark onDark hideTextOnMobile />
        </div>

        <p className="mb-3 hidden text-3xs font-semibold tracking-wider text-sidebar-text uppercase md:block">
          {workspaceLabel}
        </p>

        <nav className="space-y-2">
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={label}
              className={({ isActive }) =>
                `flex items-center justify-center gap-3 rounded-control px-3 py-2 text-xs font-medium transition md:justify-start ${
                  isActive
                    ? 'bg-sidebar-hover text-sidebar-text-active'
                    : 'text-sidebar-text hover:bg-sidebar-hover hover:text-sidebar-text-active'
                }`
              }
            >
              <Icon size={20} className="shrink-0" aria-hidden />
              <span className="hidden md:block">{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="flex flex-col items-center gap-3 border-t border-sidebar-line pt-4 md:items-stretch">
        <div className="md:hidden">
          <Avatar name={user.name} onDark />
        </div>
        <div className="hidden md:block">
          <p className="text-xs font-medium">{user.name}</p>
          <p className="text-3xs text-sidebar-text">{user.programme ?? roleLabels[user.role]}</p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          title="Log out"
          className="flex items-center justify-center gap-3 rounded-control px-3 py-2 text-xs font-medium text-sidebar-text transition hover:bg-sidebar-hover hover:text-sidebar-text-active md:justify-start"
        >
          <LogOut size={20} className="shrink-0" aria-hidden />
          <span className="hidden md:block">Log out</span>
        </button>
      </div>
    </aside>
  )
}
