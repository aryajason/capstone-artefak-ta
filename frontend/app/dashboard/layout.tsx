'use client';

import { useEffect, useState } from 'react';
import {
  LayoutGrid,
  FileText,
  Upload,
  Database,
  LogOut,
  UserCheck,
  PanelLeftClose,
  PanelLeftOpen,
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

  // State untuk mengecilkan / melebarkan sidebar
  const [collapsed, setCollapsed] = useState(false);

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

  return (
    <div className="flex min-h-screen bg-[#F8F9FA] text-gray-800 font-sans">
      {/* Sidebar Biru DIKE UGM (Collapsible) */}
      <aside
        className={`${
          collapsed ? 'w-20 px-3' : 'w-64 px-5'
        } bg-[#063970] text-white relative overflow-hidden flex flex-col justify-between py-6 shrink-0 transition-all duration-300`}
      >
        {/* Ornamen Geometris di Pojok Bawah (tampil saat sidebar terbuka) */}
        {!collapsed && (
          <img
            src="/sidebar-pattern.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute bottom-0 left-0 w-full h-auto object-contain opacity-95"
          />
        )}

        {/* Bagian Atas: Logo + Navigasi */}
        <div className="relative z-10">
          {/* Header Brand DIKE UGM */}
          <div
            className={`flex items-center mb-8 ${
              collapsed ? 'justify-center' : 'space-x-3'
            }`}
          >
            <div className="bg-white text-[#063970] font-extrabold w-10 h-10 rounded-xl flex items-center justify-center text-xs shrink-0 shadow-sm">
              {/* Ganti dengan <img src="/logo-dike.png" alt="DIKE" className="w-7 h-7 object-contain" /> jika sudah diekspor */}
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

          {/* Label Workspace */}
          {!collapsed && (
            <div className="text-[10px] font-semibold text-blue-200/70 tracking-wider uppercase mb-3 px-2">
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

          {/* Info User (Ditempatkan di bawah menu seperti pada desain Figma) */}
          <div
            className={`mt-8 pt-5 border-t border-white/15 ${
              collapsed ? 'flex flex-col items-center' : 'px-2'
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
                <div className="font-semibold text-xs text-white truncate">
                  {user.name || user.email}
                </div>
                <div className="text-[10px] text-blue-200/80 mt-0.5 truncate">
                  {user.programme || 'Student'}
                  {user.studentNumber ? ` • ${user.studentNumber}` : ''}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bagian Bawah: Tombol Logout */}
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

      {/* Konten Utama */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top Navbar dengan tombol Collapse/Expand Sidebar */}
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
            <span className="truncate">DCSE Thesis Artifact Repository / Student Workspace</span>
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

        <div className="flex-1 overflow-auto">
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
                    className="w-full py-2 bg-[#063970] hover:bg-[#052d59] text-white rounded-md text-xs font-medium"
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
    </div>
  );
}