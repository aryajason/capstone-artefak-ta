'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ListFilter } from 'lucide-react';
import { AuditLogItem, fetchAdminAuditLogs } from '../../../lib/admin';
import { getStatusBadge, SubmissionStatus } from '../../../lib/submissions';

const PAGE_SIZE = 12;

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

function formatStatusText(status?: string | null) {
  if (!status) return '—';
  const map: Record<string, string> = {
    DRAFT: 'Draft',
    SUBMITTED: 'Terkirim',
    NEED_REVISION: 'Perlu Revisi',
    VERIFIED: 'Terverifikasi',
    REVOKED: 'Dicabut',
  };
  return map[status] || status;
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState('');
  const [showMobileFilter, setShowMobileFilter] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setPage(1);
  }, [actionFilter]);

  useEffect(() => {
    setLoading(true);
    fetchAdminAuditLogs({
      action: actionFilter || undefined,
      page,
      pageSize: PAGE_SIZE,
    } as Parameters<typeof fetchAdminAuditLogs>[0])
      .then((res) => {
        setLogs(res.items ?? []);
        setTotal((res as { total?: number }).total ?? res.items?.length ?? 0);
      })
      .catch(() => {
        setLogs([]);
        setTotal(0);
      })
      .finally(() => setLoading(false));
  }, [actionFilter, page]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const startItem = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(page * PAGE_SIZE, total);
  const pageNumbers = getPageNumbers(page, totalPages);

  return (
    <div className="p-5 md:p-8 space-y-4 md:space-y-5 max-w-8xl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Audit Logs</h1>
          <p className="text-xs text-gray-500 mt-1">
            Lacak perubahan status submission di seluruh repository.
          </p>
        </div>

        {/* Filter Desktop & Tablet */}
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="hidden md:block px-3.5 py-2 text-xs border border-gray-200 rounded-lg bg-white text-gray-700 shadow-xs focus:outline-none focus:border-[#063A7B]"
        >
          <option value="">Semua aksi</option>
          <option value="STATUS_CHANGE">STATUS_CHANGE</option>
          <option value="METADATA_EDIT">METADATA_EDIT</option>
          <option value="FILE_REPLACED">FILE_REPLACED</option>
          <option value="CODE_CHECKED">CODE_CHECKED</option>
          <option value="CODE_REVOKED">CODE_REVOKED</option>
        </select>
      </div>

      {/* === TAMPILAN HP (< md) === */}
      <div className="md:hidden space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-gray-500">
            {loading ? 'Memuat...' : `${total} entri`}
          </span>
          <button
            type="button"
            onClick={() => setShowMobileFilter((prev) => !prev)}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-white border border-gray-200 text-xs font-medium text-gray-700 shadow-xs cursor-pointer"
          >
            <ListFilter size={13} />
            <span>Filter</span>
          </button>
        </div>

        {showMobileFilter && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { value: '', label: 'Semua' },
              { value: 'STATUS_CHANGE', label: 'Status' },
              { value: 'METADATA_EDIT', label: 'Edit Metadata' },
              { value: 'FILE_REPLACED', label: 'Ganti PDF' },
              { value: 'CODE_CHECKED', label: 'Cek Kode' },
              { value: 'CODE_REVOKED', label: 'Cabut Kode' },
            ].map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setActionFilter(item.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                  actionFilter === item.value
                    ? 'bg-[#063A7B] text-white'
                    : 'bg-white border border-gray-200 text-gray-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-5 text-xs text-gray-400">Memuat riwayat aktivitas...</div>
          ) : logs.length === 0 ? (
            <div className="p-5 text-xs text-gray-400">Belum ada catatan audit log.</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {logs.map((log) => {
                const oldBadge = log.oldStatus
                  ? getStatusBadge(log.oldStatus as SubmissionStatus)
                  : null;
                const newBadge = log.newStatus
                  ? getStatusBadge(log.newStatus as SubmissionStatus)
                  : null;

                return (
                  <div key={log.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-bold text-gray-900 truncate">
                        {log.submission?.title || '—'}
                      </div>
                      <div className="text-[11px] text-gray-400 whitespace-nowrap shrink-0">
                        {new Date(log.createdAt).toLocaleString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      {oldBadge && newBadge ? (
                        <>
                          <span className={`px-2 py-0.5 rounded-full border font-medium ${oldBadge.style}`}>
                            {oldBadge.label}
                          </span>
                          <span className="text-gray-400">→</span>
                          <span className={`px-2 py-0.5 rounded-full border font-medium ${newBadge.style}`}>
                            {newBadge.label}
                          </span>
                        </>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-mono">
                          {log.action}
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-gray-500">
                      oleh {log.actor ? log.actor.name : 'Sistem'}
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
          <h2 className="text-sm font-semibold text-gray-900">Riwayat aktivitas</h2>
        </div>

        {loading ? (
          <div className="p-6 text-xs text-gray-400">Memuat riwayat aktivitas...</div>
        ) : logs.length === 0 ? (
          <div className="p-6 text-xs text-gray-400">Belum ada catatan audit log.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/70 border-b border-gray-100 text-[11px] font-medium text-gray-500">
                  <th className="px-6 py-3">Submission</th>
                  <th className="px-6 py-3">User / Admin</th>
                  <th className="px-6 py-3">Status sebelumnya</th>
                  <th className="px-6 py-3">Status baru</th>
                  <th className="px-6 py-3">Tanggal dan waktu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50/50 transition">
                    <td className="px-6 py-3.5 font-medium text-gray-900 max-w-[260px] truncate">
                      {log.submission?.title || '—'}
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap">
                      {log.actor ? log.actor.name : 'Sistem'}
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap text-gray-600">
                      {log.oldStatus ? formatStatusText(log.oldStatus) : log.action}
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap text-gray-700">
                      {log.newStatus
                        ? formatStatusText(log.newStatus)
                        : log.details
                        ? JSON.stringify(log.details)
                        : '—'}
                    </td>
                    <td className="px-6 py-3.5 text-gray-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                  </tr>
                ))}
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