'use client';

import Link from 'next/link';
import { useAuth, getHomeRouteByRole } from '../../lib/auth';

export default function PublicRepositoryLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-gray-800 font-sans flex flex-col">
      <header className="flex justify-between items-center px-6 md:px-8 py-4 bg-white border-b border-gray-100">
        <Link href="/repository" className="flex items-center space-x-3">
          <div className="bg-[#0D1117] text-white font-bold px-2 py-1 rounded text-xs">
            UGM
          </div>
          <div>
            <h2 className="font-semibold text-xs leading-tight text-gray-900">Universitas Gadjah Mada</h2>
            <p className="text-[10px] text-gray-400">DCSE Thesis Artifact Repository</p>
          </div>
        </Link>

        <div>
          {user ? (
            <Link
              href={getHomeRouteByRole(user.role)}
              className="bg-[#1E293B] text-white px-4 py-2 rounded-md text-xs font-medium hover:bg-[#0F172A] transition"
            >
              My Workspace
            </Link>
          ) : (
            <Link
              href="/auth"
              className="bg-[#1E293B] text-white px-4 py-2 rounded-md text-xs font-medium hover:bg-[#0F172A] transition"
            >
              Sign In
            </Link>
          )}
        </div>
      </header>

      <main className="flex-1">{children}</main>
    </div>
  );
}