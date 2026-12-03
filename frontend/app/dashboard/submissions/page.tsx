'use client';

import { useEffect, useState } from 'react';
import { Upload, Search } from 'lucide-react';
import Link from 'next/link';
import { fetchMySubmissions, getStatusBadge, SubmissionSummary } from '../../../lib/submissions';

export default function SubmissionsPage() {
  const [submissions, setSubmissions] = useState<SubmissionSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      fetchMySubmissions({
        status: statusFilter || undefined,
        q: searchQuery.trim() || undefined,
      })
        .then((res) => setSubmissions(res.items))
        .catch(() => setSubmissions([]))
        .finally(() => setLoading(false));
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery, statusFilter]);

  return (
    <div className="p-8 space-y-6 max-w-8xl">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Submissions</h1>
          <p className="text-xs text-gray-500 mt-1">
            Review the status and records of artifacts submitted with your thesis.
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

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search your submissions by title..."
            className="w-full pl-9 pr-4 py-2 text-xs bg-white border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-gray-300"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 text-xs border border-gray-200 rounded-md bg-white text-gray-700 focus:outline-none"
        >
          <option value="">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="SUBMITTED">In Review (Submitted)</option>
          <option value="NEED_REVISION">Need Revision</option>
          <option value="VERIFIED">Verified</option>
          <option value="REVOKED">Revoked</option>
        </select>
      </div>

      {/* Table/List */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-900">
            {loading ? 'Loading...' : `${submissions.length} submission(s)`}
          </h2>
        </div>

        {loading ? (
          <div className="p-6 text-xs text-gray-400">Fetching submissions...</div>
        ) : submissions.length === 0 ? (
          <div className="p-6 text-xs text-gray-400">No submissions match your filter.</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {submissions.map((sub) => {
              const badge = getStatusBadge(sub.status);
              return (
                <Link
                  key={sub.id}
                  href={`/dashboard/submissions/${sub.id}`}
                  className="px-6 py-4 flex justify-between items-center hover:bg-gray-50 block transition"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-gray-800">{sub.title}</h3>
                    <p className="text-[11px] text-gray-400 mt-1">
                      Year {sub.year} • Advisor: {sub.advisor} • {sub.accessPolicy} • {sub.fileCount} file(s)
                    </p>
                  </div>
                  <div className="flex items-center space-x-6">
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