'use client';

import { useEffect, useRef, useState } from 'react';
import {
  LayoutGrid,
  FileText,
  Upload,
  Database,
  LogOut,
  UserCheck,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  Home,
  Bell,
  Library,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth, getHomeRouteByRole } from '../../lib/auth';
import { apiFetch, ApiError } from '../../lib/api';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading, logout, refreshUser } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  // State sidebar & dropdown akun
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  // State untuk form lengkapi profil jika profileComplete === false
  const [name, setName] = useState('');
  const [studentNumber, setStudentNumber] = useState('');
  const [programme, setProgramme] = useState('Computer Science');
  const [profileErr, setProfileErr] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.replace(`/auth?from=${encodeURIComponent(pathname)}`);
      } else if (user.role !== 'STUDENT') {
        router.replace(getHomeRouteByRole(user.role));
      }
    }
  }, [user, loading, router, pathname]);

  // Tutup dropdown saat klik di luar area menu
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (loading || !user || user.role !== 'STUDENT') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] text-xs text-gray-500">
        Loading workspace...
      </div>
    );
  }

  const initials = (user.name || user.email)
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileErr('');
    setSavingProfile(true);
    try {
      await apiFetch('/auth/me/profile', {
        method: 'PUT',
        body: JSON.stringify({ name, studentNumber, programme }),
      });
      await refreshUser();
    } catch (err) {
      setProfileErr(err instanceof ApiError ? err.message : 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const navItems = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutGrid, active: pathname === '/dashboard' },
    {
      href: '/dashboard/submissions',
      label: 'My Submissions',
      icon: FileText,
      active: pathname.startsWith('/dashboard/submissions'),
    },
    {
      href: '/dashboard/upload',
      label: 'Upload Artifact',
      icon: Upload,
      active: pathname === '/dashboard/upload',
    },
    {
      href: '/dashboard/repository',
      label: 'Repository',
      icon: Database,
      active: pathname.startsWith('/dashboard/repository'),
    },
  ];

  const mobileNavItems = [
    { href: '/dashboard', label: 'Home', icon: Home, active: pathname === '/dashboard' },
    {
      href: '/dashboard/submissions',
      label: 'Submissions',
      icon: FileText,
      active: pathname.startsWith('/dashboard/submissions'),
    },
    {
      href: '/dashboard/upload',
      label: 'Upload',
      icon: Upload,
      active: pathname === '/dashboard/upload',
    },
    {
      href: '/dashboard/repository',
      label: 'Repository',
      icon: Library,
      active: pathname.startsWith('/dashboard/repository'),
    },
  ];

  return (
    <div className="flex min-h-screen bg-[#F8F9FA] text-gray-800 font-sans">
      {/* Sidebar Biru DIKE UGM (Collapsible) - Hanya tampil di md ke atas */}
      <aside
        className={`hidden md:flex ${
          collapsed ? 'w-20 px-3' : 'w-64 px-5'
        } bg-[#063A7B] text-white relative overflow-hidden flex-col justify-between py-7 shrink-0 transition-all duration-300 select-none`}
      >
        {/* === GRID ORNAMEN POJOK KANAN BAWAH (sesuai Sidebar.svg) === */}
        {!collapsed && (
          <div
            className="pointer-events-none select-none absolute bottom-0 right-0 grid grid-cols-3 w-[174px] z-0"
            aria-hidden="true"
          >
            <div className="aspect-square" />
            <div className="aspect-square" />
            <div className="aspect-square">
              <img src="/Tile/quarter.svg" alt="" className="w-full h-full object-cover block" />
            </div>
            <div className="aspect-square" />
            <div className="aspect-square">
              <img src="/Tile/sparkleTile.svg" alt="" className="w-full h-full object-cover block" />
            </div>
            <div className="aspect-square">
              <img src="/Tile/flower.svg" alt="" className="w-full h-full object-cover block" />
            </div>
            <div className="aspect-square">
              <img src="/Tile/arches.svg" alt="" className="w-full h-full object-cover block" />
            </div>
            <div className="aspect-square">
              <img src="/Tile/checker.svg" alt="" className="w-full h-full object-cover block" />
            </div>
            <div className="aspect-square">
              <img src="/Tile/capsules.svg" alt="" className="w-full h-full object-cover block" />
            </div>
          </div>
        )}

        {/* Bagian Atas: Logo + Navigasi + Info User */}
        <div className="relative z-10">
          {/* Header Brand */}
          <div
            className={`flex items-center mb-9 ${
              collapsed ? 'justify-center' : 'space-x-3.5'
            }`}
          >
            <div className="bg-white w-11 h-11 rounded-xl flex flex-col items-center justify-center shrink-0 shadow-sm leading-none">
              <span className="text-[7px] font-bold tracking-widest text-[#EAB308] -mb-0.5">
                •••
              </span>
              <span className="text-[#063A7B] font-extrabold text-[13px] tracking-tighter">
                DIKE
              </span>
            </div>
            {!collapsed && (
              <div className="overflow-hidden">
                <h2 className="font-bold text-[15px] leading-[1.2] text-white tracking-tight">
                  Universitas Gadjah Mada
                </h2>
                <p className="text-[11px] text-blue-100/75 leading-[1.3] mt-0.5">
                  Computer Science & Electronics
                </p>
              </div>
            )}
          </div>

          {!collapsed && (
            <div className="text-[11px] font-medium text-blue-200/70 tracking-wider uppercase mb-3 px-1">
              Student Workspace
            </div>
          )}

          {/* Navigasi Sidebar */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  className={`flex items-center ${
                    collapsed ? 'justify-center px-0 py-3' : 'space-x-3.5 px-3.5 py-2.5'
                  } rounded-xl text-[13px] transition ${
                    item.active
                      ? 'bg-[#174A8B] text-white font-semibold shadow-xs'
                      : 'text-blue-100/75 font-normal hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon size={18} strokeWidth={item.active ? 2 : 1.75} className="shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </nav>

          {/* Info User di Sidebar */}
          <div
            className={`mt-10 ${
              collapsed ? 'flex flex-col items-center' : 'px-1'
            }`}
          >
            {collapsed ? (
              <div
                title={`${user.name || user.email} (${user.programme || 'Student'})`}
                className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center font-bold text-xs text-white"
              >
                {initials}
              </div>
            ) : (
              <div>
                <div className="font-semibold text-[13px] text-white truncate">
                  {user.name || user.email}
                </div>
                <div className="text-[11px] text-blue-100/70 mt-0.5 leading-snug">
                  {user.programme || 'Student'}
                  {user.studentNumber ? ` • ${user.studentNumber}` : ''}
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Konten Utama */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* === MOBILE HEADER (< md) === */}
        <header className="flex md:hidden items-center justify-between px-4 py-3 bg-[#063A7B] text-white shrink-0">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="bg-white w-9 h-9 rounded-lg flex flex-col items-center justify-center shrink-0 shadow-sm leading-none">
              <span className="text-[6px] font-bold tracking-widest text-[#EAB308] -mb-0.5">
                •••
              </span>
              <span className="text-[#063A7B] font-extrabold text-[11px] tracking-tighter">
                DIKE
              </span>
            </div>
            <div className="truncate">
              <div className="text-[13px] font-bold leading-tight text-white truncate">
                Thesis Artifact Repository
              </div>
              <div className="text-[10px] text-blue-100/80 leading-tight mt-0.5">
                UGM · DIKE
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3 shrink-0" ref={mobileMenuRef}>
            <Link
              href="/dashboard/submissions"
              aria-label="Submissions"
              className="p-1.5 text-white/90 hover:text-white"
            >
              <Bell size={18} />
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="w-8 h-8 rounded-full bg-[#FDE047] text-[#063A7B] flex items-center justify-center font-bold text-xs cursor-pointer"
              >
                {initials}
              </button>

              {mobileMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-gray-100 shadow-lg py-1.5 z-50 text-gray-800">
                  <div className="px-4 py-2.5 border-b border-gray-100">
                    <div className="font-semibold text-xs text-gray-900 truncate">
                      {user.name || 'Student'}
                    </div>
                    <div className="text-[11px] text-gray-400 truncate mt-0.5">
                      {user.email}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center space-x-2.5 px-4 py-2.5 text-xs font-medium text-rose-600 hover:bg-rose-50 transition text-left"
                  >
                    <LogOut size={14} />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* === DESKTOP/TABLET TOP NAVBAR (md ke atas - TIDAK BERUBAH) === */}
        <header className="hidden md:flex justify-between items-center px-4 md:px-8 py-3.5 bg-white border-b border-gray-100 text-xs text-gray-500 shrink-0">
          <div className="flex items-center space-x-3 truncate">
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-1.5 rounded-md text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition"
            >
              {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            </button>
            <span className="truncate">DCSE Thesis Artifact Repository / Student Workspace</span>
          </div>

          {/* Dropdown Akun */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="flex items-center space-x-2.5 px-2.5 py-1.5 rounded-lg hover:bg-gray-50 transition"
            >
              <span className="hidden sm:inline text-gray-700 font-medium">
                {user.name || user.email}
              </span>
              <div className="w-7 h-7 rounded-full bg-[#063A7B]/10 text-[#063A7B] flex items-center justify-center font-bold text-xs shrink-0">
                {initials}
              </div>
              <ChevronDown
                size={14}
                className={`text-gray-400 transition-transform duration-200 ${
                  menuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-gray-100 shadow-lg py-1.5 z-50">
                <div className="px-4 py-2.5 border-b border-gray-100">
                  <div className="font-semibold text-xs text-gray-900 truncate">
                    {user.name || 'Student'}
                  </div>
                  <div className="text-[11px] text-gray-400 truncate mt-0.5">
                    {user.email}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center space-x-2.5 px-4 py-2.5 text-xs font-medium text-rose-600 hover:bg-rose-50 transition text-left"
                >
                  <LogOut size={14} />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-auto pb-20 md:pb-0">
          {!user.profileComplete ? (
            <div className="p-8 max-w-lg mx-auto mt-8">
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4">
                <div className="flex items-center space-x-2 text-gray-900">
                  <UserCheck size={18} />
                  <h2 className="text-base font-bold">Complete Your Student Profile</h2>
                </div>
                <p className="text-xs text-gray-500">
                  Please fill in your full name, student ID (NIM), and study programme before uploading thesis artifacts.
                </p>

                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Budi Santoso"
                      className="w-full px-3 py-2 border border-gray-200 rounded-md text-xs text-gray-900"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Student Number (NIM)</label>
                    <input
                      type="text"
                      value={studentNumber}
                      onChange={(e) => setStudentNumber(e.target.value)}
                      placeholder="24/538363/PA/22841"
                      className="w-full px-3 py-2 border border-gray-200 rounded-md text-xs text-gray-900"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Study Programme</label>
                    <input
                      type="text"
                      value={programme}
                      onChange={(e) => setProgramme(e.target.value)}
                      placeholder="Computer Science"
                      className="w-full px-3 py-2 border border-gray-200 rounded-md text-xs text-gray-900"
                      required
                    />
                  </div>

                  {profileErr && (
                    <p className="text-xs text-red-600 bg-red-50 p-2 rounded border border-red-100">{profileErr}</p>
                  )}

                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="w-full py-2 bg-[#063A7B] hover:bg-[#052d59] text-white rounded-md text-xs font-medium"
                  >
                    {savingProfile ? 'Saving...' : 'Save Profile'}
                  </button>
                </form>
              </div>
            </div>
          ) : (
            children
          )}
        </div>
      </main>

      {/* === MOBILE BOTTOM NAVIGATION (< md) === */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-200 grid grid-cols-4">
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center justify-center py-2.5 text-[11px] transition ${
                item.active ? 'text-[#063A7B] font-semibold' : 'text-gray-400 font-normal'
              }`}
            >
              {item.active && (
                <span className="absolute top-0 w-7 h-0.5 bg-[#EAB308] rounded-full" />
              )}
              <Icon size={18} strokeWidth={item.active ? 2 : 1.75} />
              <span className="mt-1">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}