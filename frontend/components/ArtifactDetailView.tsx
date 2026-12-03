'use client';

import { useEffect, useState } from 'react';
import { Eye, ShieldCheck, Lock, Shield, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { fetchPublicArtifactDetail, PublicArtifactDetail } from '../lib/repository';
import { formatBytes } from '../lib/submissions';
import { ApiError, getToken } from '../lib/api';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

function shortChecksum(hash?: string | null) {
  if (!hash) return '-';
  if (hash.length <= 12) return hash;
  return `${hash.slice(0, 4).toUpperCase()}...${hash.slice(-4).toUpperCase()}`;
}

export function ArtifactDetailView({
  id,
  backHref = '/dashboard/repository',
}: {
  id: string;
  backHref?: string;
}) {
  const [data, setData] = useState<PublicArtifactDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // State PDF viewer (/view)
  const [viewingPdf, setViewingPdf] = useState(false);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [viewError, setViewError] = useState('');

  useEffect(() => {
    fetchPublicArtifactDetail(id)
      .then((res) => setData(res))
      .catch((err) => setErrorMsg(err instanceof ApiError ? err.message : 'Artefak tidak ditemukan.'))
      .finally(() => setLoading(false));
  }, [id]);

  // Bersihkan blob URL saat komponen unmount atau viewer ditutup
  useEffect(() => {
    return () => {
      if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
    };
  }, [pdfBlobUrl]);

  const pdfFile = data?.files.find((f) => f.kind === 'DOCUMENT') || data?.files[0];

  const handleViewPdf = async () => {
    if (!pdfFile) return;
    setViewError('');
    setViewingPdf(true);

    try {
      const token = getToken();
      const res = await fetch(`${API_BASE_URL}/artifacts/${id}/files/${pdfFile.id}/view`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });

      if (!res.ok) {
        let msg = 'Gagal membuka dokumen PDF.';
        try {
          const errJson = await res.json();
          if (errJson?.error?.message) msg = errJson.error.message;
        } catch {
          // Abaikan error parsing JSON
        }
        throw new Error(msg);
      }

      const blob = await res.blob();
      if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
      const url = URL.createObjectURL(blob);
      setPdfBlobUrl(url);
    } catch (err) {
      setViewError(err instanceof Error ? err.message : 'Gagal membuka dokumen PDF.');
    } finally {
      setViewingPdf(false);
    }
  };

  const closePdfViewer = () => {
    if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
    setPdfBlobUrl(null);
  };

  if (loading) {
    return <div className="p-6 md:p-8 text-xs text-gray-500 max-w-6xl mx-auto">Memuat detail artefak...</div>;
  }

  if (errorMsg || !data) {
    return (
      <div className="p-6 md:p-8 text-xs text-red-600 max-w-6xl mx-auto">
        {errorMsg || 'Artefak tidak ditemukan.'}
      </div>
    );
  }

  // === TAMPILAN PDF VIEWER (VIEW ONLY) ===
  if (pdfBlobUrl) {
    return (
      <div
        onContextMenu={(e) => e.preventDefault()}
        className="fixed inset-0 z-50 bg-white flex flex-col md:static md:inset-auto md:z-auto md:bg-transparent md:p-8 md:space-y-4 md:max-w-8xl md:mx-auto"
      >
        {/* Header Mobile (< md) */}
        <div className="md:hidden bg-[#063A7B] text-white px-4 py-3 flex items-center space-x-3 shrink-0">
          <button
            type="button"
            onClick={closePdfViewer}
            aria-label="Kembali ke detail artefak"
            className="p-1 -ml-1 text-white/90 hover:text-white cursor-pointer"
          >
            <ArrowLeft size={18} />
          </button>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white truncate">{data.title}</div>
            <div className="text-[11px] text-blue-100/80 truncate">
              {pdfFile?.fileName}
            </div>
          </div>
        </div>

        {/* Sub-bar Mobile (< md) */}
        <div className="md:hidden bg-white px-4 py-2.5 border-b border-gray-200 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-gray-500 truncate pr-2">
            {data.student.name}
          </span>
          <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-[#E8F0FA] text-[#063A7B] text-xs font-medium shrink-0">
            <Lock size={12} />
            <span>Hanya lihat</span>
          </span>
        </div>

        {/* Top Control Bar Desktop & Tablet (md+) */}
        <div className="hidden md:flex items-center justify-between bg-white rounded-xl border border-gray-200/80 px-5 py-3 shadow-xs gap-4">
          <div className="flex items-center space-x-4 min-w-0">
            <button
              type="button"
              onClick={closePdfViewer}
              className="inline-flex items-center space-x-1.5 text-xs font-medium text-gray-700 hover:text-gray-900 pr-4 border-r border-gray-200 shrink-0 cursor-pointer"
            >
              <ArrowLeft size={14} />
              <span>Kembali</span>
            </button>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-gray-900 truncate">{data.title}</div>
              <div className="text-[11px] text-gray-500 truncate mt-0.5">
                {pdfFile?.fileName} · {data.student.name}
              </div>
            </div>
          </div>

          <span className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-[#E8F0FA] text-[#063A7B] text-xs font-medium shrink-0">
            <Lock size={12} />
            <span>Hanya lihat</span>
          </span>
        </div>

        {/* Area Viewport PDF */}
        <div className="flex-1 bg-[#4B5563] p-2.5 md:p-5 md:rounded-xl overflow-hidden flex flex-col">
          <iframe
            src={`${pdfBlobUrl}#toolbar=0&navpanes=0`}
            title={pdfFile?.fileName || 'Thesis PDF'}
            className="w-full flex-1 md:min-h-[70vh] border-0 rounded-md bg-white"
          />
        </div>

        {/* Bar Keterangan Watermark */}
        <div className="bg-white border-t border-gray-200 md:border md:border-gray-200/80 md:rounded-xl px-4 py-3 flex items-center space-x-2.5 text-[11px] md:text-xs text-gray-600 shrink-0">
          <Shield size={15} className="text-gray-500 shrink-0" />
          <span>
            Download, cetak, dan salin dinonaktifkan. Setiap halaman diberi watermark DIKE UGM, email Anda, dan waktu Anda membukanya.
          </span>
        </div>
      </div>
    );
  }

  const verifiedDate = data.verifiedAt || data.createdAt;
  const formattedDate = verifiedDate
    ? new Date(verifiedDate).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
    : '-';

  const isPrivate = data.accessPolicy === 'PRIVATE';

  return (
    <div className="p-5 md:p-8 space-y-5 md:space-y-6 max-w-8xl mx-auto">
      {/* === HEADER === */}
      <div>
        <Link
          href={backHref}
          className="inline-flex items-center space-x-1.5 text-xs text-gray-500 hover:text-gray-800 mb-3"
        >
          <ArrowLeft size={14} />
          <span>Kembali ke Repository</span>
        </Link>

        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-gray-900 leading-snug">
              {data.title}
            </h1>
            <p className="text-xs text-gray-500 mt-1.5">
              Artefak penelitian dari {data.student.name} · {data.student.programme} · {data.year}
            </p>
          </div>

          {pdfFile && (
            <button
              type="button"
              onClick={handleViewPdf}
              disabled={viewingPdf}
              className="w-full md:w-auto flex items-center justify-center space-x-2 bg-[#1D2B44] hover:bg-[#131D30] disabled:opacity-50 text-white px-4 py-3 md:py-2.5 rounded-xl md:rounded-lg text-xs font-semibold md:font-medium transition shrink-0 cursor-pointer"
            >
              <Eye size={15} />
              <span>{viewingPdf ? 'Membuka PDF...' : 'Lihat Artefak'}</span>
            </button>
          )}
        </div>

        {viewError && (
          <div className="mt-3 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {viewError}
          </div>
        )}
      </div>

      {/* === TAMPILAN HP (< md) === */}
      <div className="md:hidden space-y-4">
        <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-3">Akses</h2>
          <div className="flex items-start space-x-2.5">
            {isPrivate ? (
              <Shield size={15} className="text-gray-600 shrink-0 mt-0.5" />
            ) : (
              <Lock size={15} className="text-gray-700 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="text-xs font-semibold text-gray-900">
                {isPrivate ? 'Privat · Hanya lihat' : 'Semua pengguna login · Hanya lihat'}
              </div>
              <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">
                {isPrivate
                  ? 'Hanya dapat diakses oleh pemilik dan admin repository.'
                  : 'Semua pengguna login bisa membaca PDF secara online. Download dan cetak dinonaktifkan. Dataset dan source code hanya untuk pemilik dan admin.'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs p-5 space-y-3.5">
          <h2 className="text-sm font-semibold text-gray-900">Informasi Artefak</h2>

          <div>
            <div className="text-[11px] text-gray-400">Penulis</div>
            <div className="text-xs font-medium text-gray-900 mt-0.5">{data.student.name}</div>
          </div>

          <div>
            <div className="text-[11px] text-gray-400">Pembimbing</div>
            <div className="text-xs font-medium text-gray-900 mt-0.5">{data.advisor}</div>
          </div>

          {data.keywords && data.keywords.length > 0 && (
            <div>
              <div className="text-[11px] text-gray-400">Kata kunci</div>
              <div className="text-xs font-medium text-gray-900 mt-0.5">
                {data.keywords.join(', ')}
              </div>
            </div>
          )}

          {data.abstract && (
            <div>
              <div className="text-[11px] text-gray-400">Deskripsi</div>
              <div className="text-xs text-gray-700 mt-0.5 leading-relaxed">{data.abstract}</div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs p-5 space-y-3.5">
          <h2 className="text-sm font-semibold text-gray-900">Informasi File</h2>

          {pdfFile && (
            <div>
              <div className="text-[11px] text-gray-400">Thesis PDF</div>
              <div className="text-xs font-medium text-gray-900 mt-0.5 break-all">
                {pdfFile.fileName} · {formatBytes(pdfFile.sizeBytes)}
              </div>
            </div>
          )}

          <div>
            <div className="text-[11px] text-gray-400">Lampiran</div>
            <div className="text-xs text-gray-700 mt-0.5">
              Dataset dan source code hanya bisa diakses pemilik dan admin
            </div>
          </div>

          <div>
            <div className="text-[11px] text-gray-400">Diunggah</div>
            <div className="text-xs font-medium text-gray-900 mt-0.5">{formattedDate}</div>
          </div>

          <div className="pt-2 border-t border-gray-100 flex items-start space-x-2.5">
            <ShieldCheck size={16} className="text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-semibold text-emerald-700">Integritas terverifikasi</div>
              {pdfFile?.checksum && (
                <div className="text-[11px] font-mono text-gray-400 mt-0.5">
                  SHA-256 · {shortChecksum(pdfFile.checksum)}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* === TAMPILAN TABLET & LAPTOP (md ke atas) === */}
      <div className="hidden md:grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Informasi Artefak</h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-3 gap-y-4 text-xs">
                <div className="text-gray-500">Penulis</div>
                <div className="col-span-2 font-medium text-gray-900">{data.student.name}</div>

                <div className="text-gray-500 border-t border-gray-100 pt-4">Program studi</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-100 pt-4">
                  {data.student.programme}
                </div>

                <div className="text-gray-500 border-t border-gray-100 pt-4">Pembimbing</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-100 pt-4">
                  {data.advisor}
                </div>

                {data.keywords && data.keywords.length > 0 && (
                  <>
                    <div className="text-gray-500 border-t border-gray-100 pt-4">Kata kunci</div>
                    <div className="col-span-2 font-medium text-gray-900 border-t border-gray-100 pt-4">
                      {data.keywords.join(', ')}
                    </div>
                  </>
                )}

                {data.abstract && (
                  <>
                    <div className="text-gray-500 border-t border-gray-100 pt-4">Deskripsi</div>
                    <div className="col-span-2 text-gray-700 border-t border-gray-100 pt-4 leading-relaxed">
                      {data.abstract}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Informasi File</h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-3 gap-y-4 text-xs">
                {pdfFile && (
                  <>
                    <div className="text-gray-500">Thesis PDF</div>
                    <div className="col-span-2 font-medium text-gray-900 break-all">
                      {pdfFile.fileName} · {formatBytes(pdfFile.sizeBytes)}
                    </div>
                  </>
                )}

                <div className="text-gray-500 border-t border-gray-100 pt-4">Lampiran</div>
                <div className="col-span-2 text-gray-700 border-t border-gray-100 pt-4">
                  Dataset dan source code hanya bisa diakses pemilik dan admin
                </div>

                <div className="text-gray-500 border-t border-gray-100 pt-4">Tahun</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-100 pt-4">
                  {data.year}
                </div>

                <div className="text-gray-500 border-t border-gray-100 pt-4">Diunggah</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-100 pt-4">
                  {formattedDate}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Integritas File</h2>
            </div>
            <div className="p-6 flex items-start space-x-3">
              <ShieldCheck size={18} className="text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-xs font-semibold text-emerald-700">Integritas terverifikasi</h3>
                <p className="text-[11px] text-gray-500 mt-1">Checksum SHA-256 cocok</p>
                {pdfFile?.checksum && (
                  <p
                    title={pdfFile.checksum}
                    className="text-[11px] font-mono text-gray-400 mt-0.5"
                  >
                    {shortChecksum(pdfFile.checksum)}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Akses</h2>
            </div>
            <div className="p-6">
              <div className="text-xs font-semibold text-gray-900">
                {isPrivate ? 'Privat' : 'Semua pengguna login'}
              </div>
              <p className="text-[11px] text-gray-500 mt-1.5 leading-relaxed">
                {isPrivate
                  ? 'Hanya dapat diakses oleh pemilik dan admin repository.'
                  : 'Hanya lihat. Semua pengguna login bisa membaca PDF secara online; download dan cetak dinonaktifkan. Dataset dan source code hanya bisa diakses pemilik dan admin.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}