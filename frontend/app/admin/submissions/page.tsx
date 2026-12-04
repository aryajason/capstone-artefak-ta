'use client';

import { useEffect, useState } from 'react';
import { Search, ArrowRight, ArrowLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { AdminSubmissionSummary, fetchAdminSubmissions } from '../../../lib/admin';
import { getStatusBadge } from '../../../lib/submissions';

const PAGE_SIZE = 8;

function getPageNumbers(current: number, totalPages: number): (number | '...')[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: (number | '...')[] = [1];
  if (current > 3) pages.push('...');

  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (current < totalPages - 2) pages.push('...');
  pages.push(totalPages);
  return pages;
}

export default function AdminSubmissionsPage() {
  const [submissions, setSubmissions] = useState<AdminSubmissionSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest'>('newest');
  const [loading, setLoading] = useState(true);

  // Reset ke halaman 1 saat pencarian, filter status, atau urutan berubah
  useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter, sortBy]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      fetchAdminSubmissions({
        status: statusFilter || undefined,
        q: searchQuery.trim() || undefined,
        sort: sortBy,
        page,
        pageSize: PAGE_SIZE,
      } as Parameters<typeof fetchAdminSubmissions>[0])
        .then((res) => {
          setSubmissions(res.items ?? []);
          setTotal(res.total ?? 0);
        })
        .catch(() => {
          setSubmissions([]);
          setTotal(0);
        })
        .finally(() => setLoading(false));
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery, statusFilter, sortBy, page]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const startItem = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(page * PAGE_SIZE, total);
  const pageNumbers = getPageNumbers(page, totalPages);

  const getSubmittedDate = (sub: AdminSubmissionSummary) => {
    const rawDate = (sub as AdminSubmissionSummary & { submittedAt?: string | null }).submittedAt || sub.updatedAt;
    return new Date(rawDate).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div className="p-5 md:p-8 space-y-4 md:space-y-5 max-w-8xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Submissions</h1>
        <p className="text-xs text-gray-500 mt-1">
          Cari dan review semua submission artefak mahasiswa.
        </p>
      </div>

      {/* Search & Filters */}
      <div className="space-y-3 md:space-y-0 md:flex md:items-center md:gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama mahasiswa atau judul artefak"
            className="w-full pl-10 pr-4 py-2.5 text-xs bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#063A7B] focus:ring-1 focus:ring-[#063A7B] shadow-xs text-gray-900 placeholder-gray-400"
          />
        </div>

        {/* Filter Pills khusus HP (< md) */}
        <div className="flex md:hidden items-center gap-2 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => {
              setStatusFilter('');
              setSortBy('newest');
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition cursor-pointer ${
              statusFilter === '' && sortBy === 'newest'
                ? 'bg-[#063A7B] text-white'
                : 'bg-white border border-gray-200 text-gray-700'
            }`}
          >
            Semua
          </button>
          {[
            { value: 'SUBMITTED', label: 'Terkirim' },
            { value: 'NEED_REVISION', label: 'Perlu Revisi' },
            { value: 'VERIFIED', label: 'Terverifikasi' },
            { value: 'REVOKED', label: 'Dicabut' },
          ].map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setStatusFilter(statusFilter === item.value ? '' : item.value)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                statusFilter === item.value
                  ? 'bg-[#063A7B] text-white'
                  : 'bg-white border border-gray-200 text-gray-700'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSortBy(sortBy === 'oldest' ? 'newest' : 'oldest')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition cursor-pointer ${
              sortBy === 'oldest'
                ? 'bg-[#063A7B] text-white'
                : 'bg-white border border-gray-200 text-gray-700'
            }`}
          >
            Terlama
          </button>
        </div>

        {/* Dropdown Filter Desktop & Tablet (md+) */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2.5 text-xs border border-gray-200 rounded-lg bg-white text-gray-700 shadow-xs focus:outline-none focus:border-[#063A7B]"
          >
            <option value="">Semua status</option>
            <option value="SUBMITTED">Terkirim</option>
            <option value="NEED_REVISION">Perlu Revisi</option>
            <option value="VERIFIED">Terverifikasi</option>
            <option value="REVOKED">Dicabut</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest')}
            className="px-3.5 py-2.5 text-xs border border-gray-200 rounded-lg bg-white text-gray-700 shadow-xs focus:outline-none focus:border-[#063A7B]"
          >
            <option value="newest">Urutkan: Terbaru</option>
            <option value="oldest">Urutkan: Terlama</option>
          </select>
        </div>
      </div>

      {/* === TAMPILAN HP (< md): Card Terpisah + Pagination Ringkas === */}
      <div className="md:hidden space-y-3">
        <div className="text-xs font-medium text-gray-500">
          {loading ? 'Memuat antrean...' : `${total} submission`}
        </div>

        {loading ? (
          <div className="bg-white rounded-xl border border-gray-200/80 p-5 text-xs text-gray-400">
            Memuat antrean submission...
          </div>
        ) : submissions.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200/80 p-5 text-xs text-gray-400">
            Tidak ada submission ditemukan.
          </div>
        ) : (
          <div className="space-y-3">
            {submissions.map((sub) => {
              const badge = getStatusBadge(sub.status);
              return (
                <Link
                  key={sub.id}
                  href={`/admin/submissions/${sub.id}`}
                  className="block bg-white rounded-xl border border-gray-200/80 p-4 shadow-xs hover:border-gray-300 transition"
                >
                  <h3 className="text-sm font-bold text-gray-900 leading-snug">
                    {sub.title}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">
                    {sub.student.name} · {getSubmittedDate(sub)}
                  </p>

                  <div className="flex items-center justify-between mt-3.5 pt-1">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${badge.style}`}>
                      {badge.label}
                    </span>
                    <span className="inline-flex items-center space-x-1 text-xs font-semibold text-[#063A7B]">
                      <span>Review</span>
                      <ChevronRight size={14} />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {!loading && total > 0 && (
          <div className="flex items-center justify-between pt-2 text-xs text-gray-500">
            <div>
              {startItem}–{endItem} dari {total}
            </div>
            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                aria-label="Halaman sebelumnya"
                className="w-8 h-8 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-600 disabled:opacity-40 cursor-pointer"
              >
                <ArrowLeft size={14} />
              </button>
              <span className="text-xs font-semibold text-gray-800">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                aria-label="Halaman berikutnya"
                className="w-8 h-8 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-600 disabled:opacity-40 cursor-pointer"
              >
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* === TAMPILAN TABLET & LAPTOP (md+) === */}
      <div className="hidden md:block bg-white rounded-xl border border-gray-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-900">Semua submission</h2>
          <span className="text-xs text-gray-400">
            {loading ? 'Memuat...' : `${total} submission`}
          </span>
        </div>

        {loading ? (
          <div className="p-6 text-xs text-gray-400">Memuat antrean submission...</div>
        ) : submissions.length === 0 ? (
          <div className="p-6 text-xs text-gray-400">Tidak ada submission ditemukan.</div>
        ) : (
          <>
            <div className="grid grid-cols-12 px-6 py-2.5 bg-gray-50/70 border-b border-gray-100 text-[11px] font-medium text-gray-500">
              <div className="col-span-7">Artefak & mahasiswa</div>
              <div className="col-span-2">Tanggal kirim</div>
              <div className="col-span-3 text-right pr-7">Status</div>
            </div>

            <div className="divide-y divide-gray-100">
              {submissions.map((sub) => {
                const badge = getStatusBadge(sub.status);
                return (
                  <Link
                    key={sub.id}
                    href={`/admin/submissions/${sub.id}`}
                    className="grid grid-cols-12 items-center px-6 py-3.5 hover:bg-gray-50/80 transition"
                  >
                    <div className="col-span-7 pr-4 min-w-0">
                      <h3 className="text-xs font-semibold text-gray-900 truncate">
                        {sub.title}
                      </h3>
                      <p className="text-[11px] text-gray-400 mt-0.5 truncate">
                        {sub.student.name}
                      </p>
                    </div>

                    <div className="col-span-2 text-xs text-gray-500">
                      {getSubmittedDate(sub)}
                    </div>

                    <div className="col-span-3 flex items-center justify-end space-x-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${badge.style}`}>
                        {badge.label}
                      </span>
                      <ArrowRight size={14} className="text-gray-400 shrink-0" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </>
        )}

        {/* Footer Pagination Desktop */}
        {!loading && total > 0 && (
          <div className="px-6 py-3.5 border-t border-gray-100 flex items-center justify-between gap-3 text-[11px] text-gray-500 bg-white">
            <div>
              Menampilkan <span className="font-semibold text-gray-700">{startItem}–{endItem}</span> dari{' '}
              <span className="font-semibold text-gray-700">{total}</span> submission
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-gray-400 mr-1">
                Halaman {page} dari {totalPages}
              </span>

              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                aria-label="Halaman sebelumnya"
                className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ArrowLeft size={13} />
              </button>

              {pageNumbers.map((num, idx) =>
                num === '...' ? (
                  <span key={`ellipsis-${idx}`} className="px-1 text-gray-400">
                    ...
                  </span>
                ) : (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setPage(num)}
                    className={`w-7 h-7 rounded-full text-xs font-medium flex items-center justify-center transition cursor-pointer ${
                      page === num
                        ? 'bg-[#063A7B] text-white font-semibold'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {num}
                  </button>
                )
              )}

              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                aria-label="Halaman berikutnya"
                className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}