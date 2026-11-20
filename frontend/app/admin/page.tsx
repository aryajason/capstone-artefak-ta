'use client';

import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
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

  // Total yang masuk antrean admin (di luar DRAFT)
  const nonDraftTotal = stats
    ? stats.byStatus.SUBMITTED +
      stats.byStatus.NEED_REVISION +
      stats.byStatus.VERIFIED +
      stats.byStatus.REVOKED
    : 0;

  return (
    <div className="p-8 space-y-6 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-xs text-gray-500 mt-1">
          Review repository activity and recently submitted thesis artifacts.
        </p>
      </div>

      {/* Statistik 4 Card */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="text-xs text-gray-500">Total Submitted</div>
          <div className="text-2xl font-bold text-gray-900 mt-2">
            {loading ? '—' : nonDraftTotal}
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="text-xs text-gray-500">In Review</div>
          <div className="text-2xl font-bold text-amber-600 mt-2">
            {loading ? '—' : stats?.byStatus.SUBMITTED ?? 0}
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="text-xs text-gray-500">Need Revision</div>
          <div className="text-2xl font-bold text-orange-600 mt-2">
            {loading ? '—' : stats?.byStatus.NEED_REVISION ?? 0}
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="text-xs text-gray-500">Verified</div>
          <div className="text-2xl font-bold text-emerald-600 mt-2">
            {loading ? '—' : stats?.byStatus.VERIFIED ?? 0}
          </div>
        </div>
      </div>

      {/* Tabel Recent Submissions Admin */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-sm font-semibold text-gray-900">Recent Submissions</h2>
          <Link href="/admin/submissions" className="text-xs text-blue-600 hover:underline">
            View queue
          </Link>
        </div>

        {loading ? (
          <p className="text-xs text-gray-400">Loading submissions...</p>
        ) : recentSubmissions.length === 0 ? (
          <p className="text-xs text-gray-400">No submissions in queue.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {recentSubmissions.map((sub) => {
              const badge = getStatusBadge(sub.status);
              return (
                <Link
                  key={sub.id}
                  href={`/admin/submissions/${sub.id}`}
                  className="py-4 flex justify-between items-center hover:bg-gray-50/50 transition px-2 rounded-lg first:pt-0 last:pb-0 block"
                >
                  <div>
                    <h3 className="text-xs font-semibold text-gray-800">{sub.title}</h3>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      {sub.student.name} ({sub.student.studentNumber}) • {sub.fileCount} file(s)
                    </p>
                  </div>
                  <div className="flex items-center space-x-4">
                    <span className="text-xs text-gray-400 hidden sm:inline">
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