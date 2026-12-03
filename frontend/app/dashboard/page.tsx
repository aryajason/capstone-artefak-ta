'use client';

import { useEffect, useState } from 'react';
import { Upload, ChevronRight } from 'lucide-react';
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
    <div className="p-5 md:p-8 space-y-5 md:space-y-6 max-w-8xl">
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
          className="hidden md:flex items-center space-x-2 bg-[#1E293B] text-white px-4 py-2 rounded-md text-xs font-medium hover:bg-[#0F172A] transition"
        >
          <Upload size={14} />
          <span>Upload Artifact</span>
        </Link>
      </div>

      {/* Cards Statistik */}
      <div className="grid grid-cols-3 md:grid-cols-4 gap-3 md:gap-4">
        <div className="bg-white p-4 md:p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="text-xs text-gray-500">
            <span className="md:hidden">Total</span>
            <span className="hidden md:inline">Total Submissions</span>
          </div>
          <div className="text-2xl font-bold text-gray-900 mt-1.5 md:mt-2">{totalCount}</div>
        </div>
        <div className="bg-white p-4 md:p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="text-xs text-gray-500">
            <span className="md:hidden">Submitted</span>
            <span className="hidden md:inline">In Review</span>
          </div>
          <div className="text-2xl font-bold text-gray-900 md:text-amber-600 mt-1.5 md:mt-2">
            {inReviewCount}
          </div>
        </div>
        <div className="hidden md:block bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="text-xs text-gray-500">Need Revision</div>
          <div className="text-2xl font-bold text-orange-600 mt-2">{revisionCount}</div>
        </div>
        <div className="bg-white p-4 md:p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="text-xs text-gray-500">Verified</div>
          <div className="text-2xl font-bold text-gray-900 md:text-emerald-600 mt-1.5 md:mt-2">
            {verifiedCount}
          </div>
        </div>
      </div>

      {/* Tombol Upload Full-Width khusus HP */}
      <Link
        href="/dashboard/upload"
        className="flex md:hidden items-center justify-center space-x-2 w-full bg-[#1E293B] text-white px-4 py-3 rounded-xl text-xs font-semibold hover:bg-[#0F172A] transition"
      >
        <Upload size={15} />
        <span>Upload Artifact</span>
      </Link>

      {/* Daftar Recent Submissions */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 md:p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-sm font-semibold text-gray-900">Recent submissions</h2>
          <Link href="/dashboard/submissions" className="hidden md:inline text-xs text-blue-600 hover:underline">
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
                  className="py-3.5 md:py-4 flex justify-between items-center first:pt-0 last:pb-0 hover:bg-gray-50 md:px-2 rounded transition"
                >
                  {/* Layout HP */}
                  <div className="md:hidden flex-1 pr-3">
                    <h3 className="text-[13px] font-semibold text-gray-900 leading-snug">
                      {sub.title}
                    </h3>
                    <div className="flex items-center space-x-2.5 mt-2">
                      <span className="text-[11px] text-gray-400">{sub.year}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${badge.style}`}>
                        {badge.label}
                      </span>
                    </div>
                  </div>
                  <ChevronRight size={16} className="md:hidden text-gray-400 shrink-0" />

                  {/* Layout Tablet/Laptop (tidak berubah) */}
                  <div className="hidden md:block">
                    <h3 className="text-xs font-semibold text-gray-800">{sub.title}</h3>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      {sub.year} • Advisor: {sub.advisor} • {sub.fileCount} file(s)
                    </p>
                  </div>
                  <span className={`hidden md:inline-block px-2.5 py-1 rounded-full text-[11px] font-medium border ${badge.style}`}>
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