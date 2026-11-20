'use client';

import { useEffect, useState } from 'react';
import {
  LayoutGrid,
  FileText,
  Clock,
  Database,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth, getHomeRouteByRole } from '../../lib/auth';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.replace(`/auth?from=${encodeURIComponent(pathname)}`);
      } else if (user.role !== 'ADMIN') {
        router.replace(getHomeRouteByRole(user.role));
      }
    }
  }, [user, loading, router, pathname]);

  if (loading || !user || user.role !== 'ADMIN') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] text-xs text-gray-500">
        Loading admin workspace...
      </div>
    );
  }

  const initials = (user.name || user.email)
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const navItems = [
    { href: '/admin', label: 'Dashboard', icon: LayoutGrid, active: pathname === '/admin' },
    {
      href: '/admin/submissions',
      label: 'Submissions',
      icon: FileText,
      active: pathname.startsWith('/admin/submissions'),
    },
    {
      href: '/admin/audit-logs',
      label: 'Audit Logs',
      icon: Clock,
      active: pathname.startsWith('/admin/audit-logs'),
    },
    {
      href: '/repository',
      label: 'Public Repository',
      icon: Database,
      active: false,
    },
  ];

  return (
    <div className="flex min-h-screen bg-[#F8F9FA] text-gray-800 font-sans">
      {/* Sidebar Biru DIKE UGM (Collapsible) */}
      <aside
        className={`${
          collapsed ? 'w-20 px-3' : 'w-64 px-5'
        } bg-[#063970] text-white relative overflow-hidden flex flex-col justify-between py-6 shrink-0 transition-all duration-300`}
      >
        {!collapsed && (
          <img
            src="/sidebar-pattern.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute bottom-0 left-0 w-full h-auto object-contain opacity-95"
          />
        )}

        <div className="relative z-10">
          {/* Header Brand DIKE UGM */}
          <div
            className={`flex items-center mb-8 ${
              collapsed ? 'justify-center' : 'space-x-3'
            }`}
          >
            <div className="bg-white text-[#063970] font-extrabold w-10 h-10 rounded-xl flex items-center justify-center text-xs shrink-0 shadow-sm">
              DIKE
            </div>
            {!collapsed && (
              <div className="overflow-hidden">
                <h2 className="font-semibold text-xs leading-tight text-white">
                  Universitas Gadjah Mada
                </h2>
                <p className="text-[10px] text-blue-200/80 leading-tight mt-0.5">
                  Computer Science & Electronics
                </p>
              </div>
            )}
          </div>

          {!collapsed && (
            <div className="text-[10px] font-semibold text-blue-200/70 tracking-wider uppercase mb-3 px-2">
              Admin Workspace
            </div>
          )}

          {/* Menu Admin */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  className={`flex items-center ${
                    collapsed ? 'justify-center px-0 py-2.5' : 'space-x-3 px-3 py-2.5'
                  } rounded-lg text-xs font-medium transition ${
                    item.active
                      ? 'bg-white/15 text-white shadow-sm'
                      : 'text-blue-100/75 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon size={18} className="shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </nav>

          {/* Info Admin */}
          <div
            className={`mt-8 pt-5 border-t border-white/15 ${
              collapsed ? 'flex flex-col items-center' : 'px-2'
            }`}
          >
            {collapsed ? (
              <div
                title={`${user.name || user.email} (Repository Administrator)`}
                className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center font-bold text-xs text-white"
              >
                {initials}
              </div>
            ) : (
              <div>
                <div className="font-semibold text-xs text-white truncate">
                  {user.name || user.email}
                </div>
                <div className="text-[10px] text-blue-200/80 mt-0.5 truncate">
                  Repository Administrator
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Tombol Logout */}
        <div className="relative z-10 pt-4">
          <button
            onClick={logout}
            title="Logout"
            className={`w-full flex items-center ${
              collapsed ? 'justify-center px-0 py-2.5' : 'space-x-2.5 px-3 py-2'
            } rounded-lg text-xs font-medium bg-[#063970]/85 backdrop-blur-xs text-rose-200 hover:text-white hover:bg-rose-600/80 transition`}
          >
            <LogOut size={16} className="shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Konten Utama Admin */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="flex justify-between items-center px-4 md:px-8 py-3.5 bg-white border-b border-gray-100 text-xs text-gray-500 shrink-0">
          <div className="flex items-center space-x-3 truncate">
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-1.5 rounded-md text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition"
            >
              {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            </button>
            <span className="truncate">DCSE Thesis Artifact Repository / Admin</span>
          </div>

          <div className="flex items-center space-x-3">
            <span className="hidden sm:inline text-gray-700 font-medium">
              {user.name || user.email}
            </span>
            <div className="w-7 h-7 rounded-full bg-[#063970]/10 text-[#063970] flex items-center justify-center font-bold text-xs shrink-0">
              {initials}
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-auto">{children}</div>
      </main>
    </div>
  );
}