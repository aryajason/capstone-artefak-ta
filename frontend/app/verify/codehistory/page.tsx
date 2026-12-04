'use client';

import { useEffect, useState } from 'react';
import { Search, ArrowLeft, ArrowRight } from 'lucide-react';
import { apiFetch } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';

const PAGE_SIZE = 12;

interface HistoryItem {
  id?: string;
  action: string;
  code: string;
  result?: string;
  submissionTitle?: string;
  studentName?: string;
  actorName?: string;
  submission?: { title?: string };
  actor?: { name?: string };
  createdAt: string;
}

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

function getActionBadge(action: string) {
  if (action === 'CODE_REVOKED') {
    return {
      label: 'Dicabut',
      style: 'bg-rose-50 text-rose-700 border-rose-200',
    };
  }
  if (action === 'CODE_ISSUED' || action === 'ISSUED') {
    return {
      label: 'Diterbitkan',
      style: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  }
  return {
    label: 'Dicek',
    style: 'bg-blue-50 text-[#063A7B] border-blue-200',
  };
}

export default function CodeHistoryPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch<{ items?: HistoryItem[]; total?: number }>(
      `/verification/history?page=${page}&pageSize=${PAGE_SIZE}`
    )
      .then((res) => {
        setItems(res.items ?? []);
        setTotal(res.total ?? res.items?.length ?? 0);
      })
      .catch(() => {
        setItems([]);
        setTotal(0);
      })
      .finally(() => setLoading(false));
  }, [page]);

  // Filter lokal pada halaman aktif untuk pencarian kode/judul & aksi
  const filteredItems = items.filter((item) => {
    const title = (item.submissionTitle || item.submission?.title || '').toLowerCase();
    const code = (item.code || '').toLowerCase();
    const q = searchQuery.trim().toLowerCase();

    const matchesQuery = !q || code.includes(q) || title.includes(q);
    const matchesAction = !actionFilter || item.action === actionFilter;
    return matchesQuery && matchesAction;
  });

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const startItem = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(page * PAGE_SIZE, total);
  const pageNumbers = getPageNumbers(page, totalPages);

  return (
    <div className="p-5 md:p-8 space-y-4 md:space-y-5 max-w-8xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Riwayat Kode</h1>
        <p className="text-xs text-gray-500 mt-1">
          Semua pengecekan, penerbitan, dan pencabutan kode verifikasi.
        </p>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kode atau judul artefak"
            className="w-full pl-10 pr-4 py-2.5 text-xs bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#063A7B] focus:ring-1 focus:ring-[#063A7B] shadow-xs text-gray-900 placeholder-gray-400"
          />
        </div>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="hidden md:block px-3.5 py-2.5 text-xs border border-gray-200 rounded-lg bg-white text-gray-700 shadow-xs focus:outline-none focus:border-[#063A7B]"
        >
          <option value="">Semua aksi</option>
          <option value="CODE_CHECKED">Dicek</option>
          <option value="CODE_REVOKED">Dicabut</option>
        </select>
      </div>

      {/* === TAMPILAN HP (< md) === */}
      <div className="md:hidden space-y-3">
        <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-5 text-xs text-gray-400">Memuat riwayat kode...</div>
          ) : filteredItems.length === 0 ? (
            <div className="p-5 text-xs text-gray-400">Belum ada riwayat pengecekan kode.</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filteredItems.map((item, idx) => {
                const badge = getActionBadge(item.action);
                const title = item.submissionTitle || item.submission?.title || '—';
                const actor = item.actorName || item.actor?.name || user?.name || 'Admin Fakultas';

                return (
                  <div key={item.id || `${item.code}-${idx}`} className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-bold text-gray-900">
                        {item.code}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${badge.style}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <div className="text-xs text-gray-700 truncate">{title}</div>

                    <div className="text-[11px] text-gray-400">
                      {actor} ·{' '}
                      {new Date(item.createdAt).toLocaleString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pagination Ringkas HP */}
        {!loading && total > 0 && (
          <div className="flex items-center justify-between pt-1 text-xs text-gray-500">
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
                Halaman {page} dari {totalPages}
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
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-900">Aktivitas</h2>
        </div>

        {loading ? (
          <div className="p-6 text-xs text-gray-400">Memuat riwayat kode...</div>
        ) : filteredItems.length === 0 ? (
          <div className="p-6 text-xs text-gray-400">Belum ada riwayat pengecekan kode.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/70 border-b border-gray-100 text-[11px] font-medium text-gray-500">
                  <th className="px-6 py-3">Kode</th>
                  <th className="px-6 py-3">Artefak</th>
                  <th className="px-6 py-3">Aksi</th>
                  <th className="px-6 py-3">Oleh</th>
                  <th className="px-6 py-3">Tanggal dan waktu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
                {filteredItems.map((item, idx) => {
                  const badge = getActionBadge(item.action);
                  const title = item.submissionTitle || item.submission?.title || '—';
                  const actor = item.actorName || item.actor?.name || user?.name || 'Admin Fakultas';

                  return (
                    <tr key={item.id || `${item.code}-${idx}`} className="hover:bg-gray-50/50 transition">
                      <td className="px-6 py-3.5 font-mono font-semibold text-gray-900 whitespace-nowrap">
                        {item.code}
                      </td>
                      <td className="px-6 py-3.5 text-gray-800 max-w-[260px] truncate">
                        {title}
                      </td>
                      <td className="px-6 py-3.5 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${badge.style}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 whitespace-nowrap text-gray-600">{actor}</td>
                      <td className="px-6 py-3.5 text-gray-500 whitespace-nowrap">
                        {new Date(item.createdAt).toLocaleString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer Pagination Desktop */}
        {!loading && total > 0 && (
          <div className="px-6 py-3.5 border-t border-gray-100 flex items-center justify-between gap-3 text-[11px] text-gray-500 bg-white">
            <div>
              Menampilkan <span className="font-semibold text-gray-700">{startItem}–{endItem}</span> dari{' '}
              <span className="font-semibold text-gray-700">{total}</span> entri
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