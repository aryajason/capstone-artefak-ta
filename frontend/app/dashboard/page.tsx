'use client';

import { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '../../lib/auth';
import { fetchMySubmissions, getStatusBadge, SubmissionSummary } from '../../lib/submissions';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState<SubmissionSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMySubmissions()
      .then((res) => setSubmissions(res.items))
      .catch(() => setSubmissions([]))
      .finally(() => setLoading(false));
  }, []);

  const totalCount = submissions.length;
  const inReviewCount = submissions.filter((s) => s.status === 'SUBMITTED').length;
  const verifiedCount = submissions.filter((s) => s.status === 'VERIFIED').length;
  const revisionCount = submissions.filter((s) => s.status === 'NEED_REVISION').length;

  return (
    <div className="p-8 space-y-6 max-w-8xl">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome back, {user?.name?.split(' ')[0] || 'Student'}
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Track and share thesis artifacts within the Department of Computer Science and Electronics.
          </p>
        </div>
        <Link
          href="/dashboard/upload"
          className="flex items-center space-x-2 bg-[#1E293B] text-white px-4 py-2 rounded-md text-xs font-medium hover:bg-[#0F172A] transition"
        >
          <Upload size={14} />
          <span>Upload Artifact</span>
        </Link>
      </div>

      {/* Cards Statistik */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="text-xs text-gray-500">Total Submissions</div>
          <div className="text-2xl font-bold text-gray-900 mt-2">{totalCount}</div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="text-xs text-gray-500">In Review</div>
          <div className="text-2xl font-bold text-amber-600 mt-2">{inReviewCount}</div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="text-xs text-gray-500">Need Revision</div>
          <div className="text-2xl font-bold text-orange-600 mt-2">{revisionCount}</div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="text-xs text-gray-500">Verified</div>
          <div className="text-2xl font-bold text-emerald-600 mt-2">{verifiedCount}</div>
        </div>
      </div>

      {/* Daftar Recent Submissions */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-sm font-semibold text-gray-900">Recent submissions</h2>
          <Link href="/dashboard/submissions" className="text-xs text-blue-600 hover:underline">
            View all
          </Link>
        </div>

        {loading ? (
          <p className="text-xs text-gray-400 py-4">Loading submissions...</p>
        ) : submissions.length === 0 ? (
          <p className="text-xs text-gray-400 py-4">No submissions yet. Click &quot;Upload Artifact&quot; to start.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {submissions.slice(0, 5).map((sub) => {
              const badge = getStatusBadge(sub.status);
              return (
                <Link
                  key={sub.id}
                  href={`/dashboard/submissions/${sub.id}`}
                  className="py-4 flex justify-between items-center first:pt-0 last:pb-0 hover:bg-gray-50 px-2 rounded transition"
                >
                  <div>
                    <h3 className="text-xs font-semibold text-gray-800">{sub.title}</h3>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      {sub.year} • Advisor: {sub.advisor} • {sub.fileCount} file(s)
                    </p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[11px] font-medium border ${badge.style}`}>
                    {badge.label}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}