'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import {
  AdminStats,
  AdminSubmissionSummary,
  fetchAdminStats,
  fetchAdminSubmissions,
} from '../../lib/admin';
import { getStatusBadge } from '../../lib/submissions';

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recentSubmissions, setRecentSubmissions] = useState<AdminSubmissionSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchAdminStats(), fetchAdminSubmissions({ pageSize: 5 })])
      .then(([statsRes, subsRes]) => {
        setStats(statsRes);
        setRecentSubmissions(subsRes.items);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const nonDraftTotal = stats
    ? stats.byStatus.SUBMITTED +
      stats.byStatus.NEED_REVISION +
      stats.byStatus.VERIFIED +
      stats.byStatus.REVOKED
    : 0;

  return (
    <div className="p-5 md:p-8 space-y-5 md:space-y-6 max-w-8xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-xs text-gray-500 mt-1">
          Pantau aktivitas repository dan artefak thesis yang baru dikirim.
        </p>
      </div>

      {/* Statistik: 4 card (2x2) di HP, 5 card di Tablet & Laptop */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 md:gap-4">
        <div className="bg-white p-4 md:p-5 rounded-xl border border-gray-200/80 shadow-xs">
          <div className="text-xs text-gray-500">Total Submission</div>
          <div className="text-2xl font-bold text-gray-900 mt-2">
            {loading ? '—' : nonDraftTotal}
          </div>
        </div>
        <div className="bg-white p-4 md:p-5 rounded-xl border border-gray-200/80 shadow-xs">
          <div className="text-xs text-gray-500">Terkirim</div>
          <div className="text-2xl font-bold text-gray-900 mt-2">
            {loading ? '—' : stats?.byStatus.SUBMITTED ?? 0}
          </div>
        </div>
        <div className="bg-white p-4 md:p-5 rounded-xl border border-gray-200/80 shadow-xs">
          <div className="text-xs text-gray-500">Terverifikasi</div>
          <div className="text-2xl font-bold text-gray-900 mt-2">
            {loading ? '—' : stats?.byStatus.VERIFIED ?? 0}
          </div>
        </div>
        <div className="bg-white p-4 md:p-5 rounded-xl border border-gray-200/80 shadow-xs">
          <div className="text-xs text-gray-500">Perlu Revisi</div>
          <div className="text-2xl font-bold text-gray-900 mt-2">
            {loading ? '—' : stats?.byStatus.NEED_REVISION ?? 0}
          </div>
        </div>
        <div className="hidden md:block bg-white p-5 rounded-xl border border-gray-200/80 shadow-xs">
          <div className="text-xs text-gray-500">Dicabut</div>
          <div className="text-2xl font-bold text-gray-900 mt-2">
            {loading ? '—' : stats?.byStatus.REVOKED ?? 0}
          </div>
        </div>
      </div>

      {/* Daftar Submission Terbaru */}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs p-5 md:p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-sm font-semibold text-gray-900">Submission Terbaru</h2>
          <Link href="/admin/submissions" className="hidden md:inline text-xs text-[#063A7B] hover:underline">
            Lihat antrean
          </Link>
        </div>

        {loading ? (
          <p className="text-xs text-gray-400">Memuat pengajuan...</p>
        ) : recentSubmissions.length === 0 ? (
          <p className="text-xs text-gray-400">Belum ada pengajuan di antrean.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {recentSubmissions.map((sub) => {
              const badge = getStatusBadge(sub.status);
              return (
                <Link
                  key={sub.id}
                  href={`/admin/submissions/${sub.id}`}
                  className="py-3.5 md:py-4 flex justify-between items-center hover:bg-gray-50/50 transition md:px-2 rounded-lg first:pt-0 last:pb-0"
                >
                  {/* Layout HP */}
                  <div className="md:hidden flex-1 pr-3">
                    <h3 className="text-[13px] font-semibold text-gray-900 leading-snug">
                      {sub.title}
                    </h3>
                    <div className="flex items-center space-x-2.5 mt-2">
                      <span className="text-[11px] text-gray-500">{sub.student.name}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${badge.style}`}>
                        {badge.label}
                      </span>
                    </div>
                  </div>
                  <ChevronRight size={16} className="md:hidden text-gray-400 shrink-0" />

                  {/* Layout Tablet & Laptop */}
                  <div className="hidden md:block pr-4">
                    <h3 className="text-xs font-semibold text-gray-800">{sub.title}</h3>
                    <p className="text-[11px] text-gray-400 mt-0.5">{sub.student.name}</p>
                  </div>
                  <div className="hidden md:flex items-center space-x-4 shrink-0">
                    <span className="text-xs text-gray-400">
                      {new Date(sub.updatedAt).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-medium border ${badge.style} w-28 text-center`}>
                      {badge.label}
                    </span>
                    <ArrowRight size={14} className="text-gray-400" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}