'use client';

import { useEffect, useState } from 'react';
import { Search, ArrowRight, ArrowLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { fetchPublicArtifacts, PublicArtifactSummary } from '../lib/repository';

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

function getMobileAccessBadge(policy: PublicArtifactSummary['accessPolicy']) {
  if (policy === 'PUBLIC') {
    return {
      label: 'Public',
      style: 'bg-emerald-50 text-emerald-700',
    };
  }
  if (policy === 'INTERNAL') {
    return {
      label: 'Internal',
      style: 'bg-blue-50 text-[#063A7B]',
    };
  }
  return {
    label: 'Private',
    style: 'bg-gray-100 text-gray-700',
  };
}

export function RepositoryBrowser({ basePath }: { basePath: string }) {
  const [artifacts, setArtifacts] = useState<PublicArtifactSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'title'>('newest');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Reset ke halaman 1 setiap kali filter atau pencarian berubah
  useEffect(() => {
    setPage(1);
  }, [searchQuery, yearFilter, sortBy]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      setErrorMsg('');
      fetchPublicArtifacts({
        q: searchQuery.trim() || undefined,
        year: yearFilter || undefined,
        sort: sortBy,
        page,
        pageSize: PAGE_SIZE,
      } as Parameters<typeof fetchPublicArtifacts>[0])
        .then((res) => {
          setArtifacts(res.items ?? []);
          setTotal(res.total ?? 0);
        })
        .catch((err) => {
          setErrorMsg(err?.message || 'Gagal memuat artefak terverifikasi.');
          setArtifacts([]);
          setTotal(0);
        })
        .finally(() => setLoading(false));
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery, yearFilter, sortBy, page]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const startItem = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(page * PAGE_SIZE, total);
  const pageNumbers = getPageNumbers(page, totalPages);

  return (
    <div className="p-5 md:p-8 space-y-4 md:space-y-5 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Jelajahi Artefak</h1>
        <p className="text-xs text-gray-500 mt-1.5">
          Temukan artefak penelitian terverifikasi dari Departemen Ilmu Komputer dan Elektronika.
        </p>
      </div>

      {/* Search & Filter */}
      <div className="space-y-3">
        <div className="relative">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari judul artefak, penulis, atau kata kunci"
            className="w-full pl-10 pr-4 py-2.5 text-xs bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#063A7B] focus:ring-1 focus:ring-[#063A7B] shadow-xs text-gray-900 placeholder-gray-400"
          />
        </div>

        {/* Filter Pills khusus HP (< md) */}
        <div className="flex md:hidden items-center gap-2 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => {
              setYearFilter('');
              setSortBy('newest');
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition cursor-pointer ${
              yearFilter === '' && sortBy === 'newest'
                ? 'bg-[#063A7B] text-white'
                : 'bg-white border border-gray-200 text-gray-700'
            }`}
          >
            Semua
          </button>
          {['2026', '2025', '2024'].map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() => setYearFilter(yearFilter === yr ? '' : yr)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                yearFilter === yr
                  ? 'bg-[#063A7B] text-white'
                  : 'bg-white border border-gray-200 text-gray-700'
              }`}
            >
              {yr}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSortBy(sortBy === 'title' ? 'newest' : 'title')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition cursor-pointer ${
              sortBy === 'title'
                ? 'bg-[#063A7B] text-white'
                : 'bg-white border border-gray-200 text-gray-700'
            }`}
          >
            Judul A–Z
          </button>
        </div>

        {/* Filter Dropdowns untuk Tablet & Laptop (md ke atas - tidak berubah) */}
        <div className="hidden md:flex flex-wrap items-center gap-2.5">
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="px-3.5 py-2 text-xs border border-gray-200 rounded-lg bg-white text-gray-700 shadow-xs focus:outline-none focus:border-[#063A7B]"
          >
            <option value="">Semua tahun</option>
            <option value="2026">2026</option>
            <option value="2025">2025</option>
            <option value="2024">2024</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'title')}
            className="px-3.5 py-2 text-xs border border-gray-200 rounded-lg bg-white text-gray-700 shadow-xs focus:outline-none focus:border-[#063A7B]"
          >
            <option value="newest">Urutkan: Terbaru</option>
            <option value="title">Urutkan: Judul (A–Z)</option>
          </select>
        </div>
      </div>

      {/* === TAMPILAN HP (< md): Card Terpisah + Pagination Ringkas === */}
      <div className="md:hidden space-y-3">
        <div className="text-xs font-medium text-gray-500">
          {loading ? 'Mencari di repository...' : `${total} artefak`}
        </div>

        {loading ? (
          <div className="bg-white rounded-xl border border-gray-200/80 p-5 text-xs text-gray-400">
            Memuat artefak terverifikasi...
          </div>
        ) : errorMsg ? (
          <div className="bg-white rounded-xl border border-red-200 p-5 text-xs text-red-600">
            {errorMsg}
          </div>
        ) : artifacts.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200/80 p-5 text-xs text-gray-400">
            Tidak ada artefak terverifikasi yang cocok dengan pencarian Anda.
          </div>
        ) : (
          <div className="space-y-3">
            {artifacts.map((artifact) => {
              const badge = getMobileAccessBadge(artifact.accessPolicy);
              return (
                <Link
                  key={artifact.id}
                  href={`${basePath}/${artifact.id}`}
                  className="block bg-white rounded-xl border border-gray-200/80 p-4 shadow-xs hover:border-gray-300 transition"
                >
                  <h3 className="text-sm font-bold text-gray-900 leading-snug">
                    {artifact.title}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">
                    {artifact.student.name} · {artifact.student.programme} · {artifact.year}
                  </p>

                  <div className="flex items-center justify-between mt-3.5 pt-1">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${badge.style}`}>
                      {badge.label}
                    </span>
                    <span className="inline-flex items-center space-x-1 text-xs font-semibold text-[#063A7B]">
                      <span>Lihat</span>
                      <ChevronRight size={14} />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Pagination Ringkas HP */}
        {!loading && !errorMsg && total > 0 && (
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

      {/* === TAMPILAN TABLET & LAPTOP (md ke atas - tidak berubah) === */}
      <div className="hidden md:block bg-white rounded-xl border border-gray-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-3.5 border-b border-gray-100">
          <h2 className="text-xs font-semibold text-gray-800">
            {loading ? 'Mencari di repository...' : `${total} artefak`}
          </h2>
        </div>

        {loading ? (
          <div className="p-6 text-xs text-gray-400">Memuat artefak terverifikasi...</div>
        ) : errorMsg ? (
          <div className="p-6 text-xs text-red-600">{errorMsg}</div>
        ) : artifacts.length === 0 ? (
          <div className="p-6 text-xs text-gray-400">
            Tidak ada artefak terverifikasi yang cocok dengan pencarian Anda.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {artifacts.map((artifact) => (
              <Link
                key={artifact.id}
                href={`${basePath}/${artifact.id}`}
                className="px-6 py-4 flex justify-between items-center hover:bg-gray-50/80 transition gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <h3 className="text-sm font-semibold text-gray-900 truncate">
                    {artifact.title}
                  </h3>
                  <p className="text-[11px] text-gray-500 truncate">
                    {artifact.student.name} · {artifact.student.programme} · {artifact.year}
                  </p>
                  {artifact.keywords && artifact.keywords.length > 0 && (
                    <p className="text-[11px] text-gray-400 truncate">
                      {artifact.keywords.join(', ')}
                    </p>
                  )}
                </div>

                <span className="inline-flex items-center space-x-1 text-xs font-medium text-gray-700 whitespace-nowrap shrink-0">
                  <span>Lihat</span>
                  <ArrowRight size={13} />
                </span>
              </Link>
            ))}
          </div>
        )}

        {/* Footer Pagination Desktop */}
        {!loading && !errorMsg && total > 0 && (
          <div className="px-6 py-3.5 border-t border-gray-100 flex items-center justify-between gap-3 text-[11px] text-gray-500 bg-white">
            <div>
              Menampilkan <span className="font-semibold text-gray-700">{startItem}–{endItem}</span> dari{' '}
              <span className="font-semibold text-gray-700">{total}</span> artefak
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