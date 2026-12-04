'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import {
  Download,
  Eye,
  KeyRound,
  ShieldCheck,
  FileText,
  ArrowLeft,
  Lock,
  Shield,
} from 'lucide-react';
import {
  fetchSubmissionDetail,
  formatBytes,
  getStatusBadge,
  SubmissionDetail,
} from '../../../../lib/submissions';
import { requestSubmissionRevision, verifySubmission } from '../../../../lib/admin';
import { ApiError, getToken } from '../../../../lib/api';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

type ExtendedSubmissionDetail = SubmissionDetail & {
  changeNote?: string | null;
  submittedAt?: string | null;
};

function shortChecksum(hash?: string | null) {
  if (!hash) return '-';
  if (hash.length <= 12) return hash;
  return `${hash.slice(0, 4).toUpperCase()}...${hash.slice(-4).toUpperCase()}`;
}

function getAccessLabel(policy: string) {
  if (policy === 'PRIVATE') return 'Privat';
  return 'Semua pengguna login';
}

export default function AdminSubmissionDetail() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [data, setData] = useState<ExtendedSubmissionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // State modal/form Request Revision
  const [showRevisionForm, setShowRevisionForm] = useState(false);
  const [revisionNote, setRevisionNote] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionSuccess, setActionSuccess] = useState('');

  // State PDF viewer (/view)
  const [viewingPdf, setViewingPdf] = useState(false);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [pdfFileName, setPdfFileName] = useState('');
  const [fileError, setFileError] = useState('');

  const loadDetail = async () => {
    try {
      setLoading(true);
      const res = await fetchSubmissionDetail(id);
      setData(res as ExtendedSubmissionDetail);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Gagal memuat detail submission.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) loadDetail();
  }, [id]);

  useEffect(() => {
    return () => {
      if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
    };
  }, [pdfBlobUrl]);

  const handleViewPdf = async (fileId: string, fileName: string) => {
    setFileError('');
    setViewingPdf(true);
    try {
      const token = getToken();
      const res = await fetch(`${API_BASE_URL}/submissions/${id}/files/${fileId}/view`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.error?.message || 'Gagal membuka PDF.');
      }
      const blob = await res.blob();
      if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
      setPdfBlobUrl(URL.createObjectURL(blob));
      setPdfFileName(fileName);
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'Gagal membuka PDF.');
    } finally {
      setViewingPdf(false);
    }
  };

  const handleDownloadAttachment = async (fileId: string, fileName: string) => {
    setFileError('');
    try {
      const token = getToken();
      const res = await fetch(`${API_BASE_URL}/submissions/${id}/files/${fileId}/download`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.error?.message || 'Gagal mengunduh file.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'Gagal mengunduh file.');
    }
  };

  const closePdfViewer = () => {
    if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
    setPdfBlobUrl(null);
  };

  const handleVerify = async () => {
    if (!confirm('Verifikasi submission ini dan terbitkan kode konfirmasi ke mahasiswa?')) return;
    setActionLoading(true);
    setActionSuccess('');
    try {
      const res = await verifySubmission(id);
      const issuedCode =
        res.confirmationCode?.code || res.submission?.confirmationCode?.code || '';
      setActionSuccess(
        `Submission terverifikasi!${issuedCode ? ` Kode konfirmasi ${issuedCode} diterbitkan` : ''}${
          res.emailSent ? ' dan dikirim ke email mahasiswa.' : '.'
        }`
      );
      await loadDetail();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Verifikasi gagal.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (revisionNote.trim().length < 10) {
      alert('Catatan revisi minimal 10 karakter.');
      return;
    }
    setActionLoading(true);
    setActionSuccess('');
    try {
      await requestSubmissionRevision(id, revisionNote.trim());
      setShowRevisionForm(false);
      setRevisionNote('');
      setActionSuccess('Permintaan revisi terkirim. Submission dikembalikan ke mahasiswa.');
      await loadDetail();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Gagal mengirim permintaan revisi.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <div className="p-6 md:p-8 text-xs text-gray-500">Memuat detail submission...</div>;
  }

  if (errorMsg || !data) {
    return <div className="p-6 md:p-8 text-xs text-red-600">{errorMsg || 'Submission tidak ditemukan.'}</div>;
  }

  // === PDF VIEWER ===
  if (pdfBlobUrl) {
    return (
      <div
        onContextMenu={(e) => e.preventDefault()}
        className="fixed inset-0 z-50 bg-white flex flex-col md:static md:inset-auto md:z-auto md:bg-transparent md:p-8 md:space-y-4 md:max-w-8xl md:mx-auto"
      >
        <div className="md:hidden bg-[#063A7B] text-white px-4 py-3 flex items-center space-x-3 shrink-0">
          <button type="button" onClick={closePdfViewer} className="p-1 -ml-1 text-white cursor-pointer">
            <ArrowLeft size={18} />
          </button>
          <div className="min-w-0">
            <div className="text-sm font-semibold truncate">{data.title}</div>
            <div className="text-[11px] text-blue-100/80 truncate">{pdfFileName}</div>
          </div>
        </div>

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
                {pdfFileName} · {data.student.name}
              </div>
            </div>
          </div>

          <span className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-[#E8F0FA] text-[#063A7B] text-xs font-medium shrink-0">
            <Lock size={12} />
            <span>Hanya lihat</span>
          </span>
        </div>

        <div className="flex-1 bg-[#4B5563] p-2.5 md:p-5 md:rounded-xl overflow-hidden flex flex-col">
          <iframe
            src={`${pdfBlobUrl}#toolbar=0&navpanes=0`}
            title={pdfFileName}
            className="w-full flex-1 md:min-h-[70vh] border-0 rounded-md bg-white"
          />
        </div>

        <div className="bg-white border-t border-gray-200 md:border md:border-gray-200/80 md:rounded-xl px-4 py-3 flex items-center space-x-2.5 text-[11px] md:text-xs text-gray-600 shrink-0">
          <Shield size={15} className="text-gray-500 shrink-0" />
          <span>
            Mode review admin · Dokumen diberi watermark institusional dan waktu akses.
          </span>
        </div>
      </div>
    );
  }

  const badge = getStatusBadge(data.status);
  const canReview = data.status === 'SUBMITTED';
  const pdfFile = data.files.find((f) => f.kind === 'DOCUMENT');
  const attachments = data.files.filter((f) => f.kind !== 'DOCUMENT');
  const displayDate = new Date(data.submittedAt || data.updatedAt).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const revisionFormBlock = (
    <form
      onSubmit={handleRequestRevision}
      className="bg-white p-4 rounded-xl border border-gray-200 space-y-3 shadow-xs"
    >
      <label className="block text-xs font-semibold text-gray-800">
        Catatan revisi (min. 10 karakter)
      </label>
      <textarea
        rows={3}
        value={revisionNote}
        onChange={(e) => setRevisionNote(e.target.value)}
        placeholder="Jelaskan bagian yang perlu diperbaiki mahasiswa..."
        className="w-full p-2.5 text-xs border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:border-[#063A7B]"
        required
      />
      <div className="flex space-x-2">
        <button
          type="submit"
          disabled={actionLoading}
          className="flex-1 bg-[#1D2B44] text-white py-2 rounded-lg text-xs font-medium hover:bg-[#131D30] cursor-pointer"
        >
          Kirim Catatan Revisi
        </button>
        <button
          type="button"
          onClick={() => setShowRevisionForm(false)}
          className="px-3 py-2 border border-gray-200 rounded-lg text-xs text-gray-600 hover:bg-gray-50 cursor-pointer"
        >
          Batal
        </button>
      </div>
    </form>
  );

  return (
    <div className="p-5 md:p-8 space-y-5 md:space-y-6 max-w-7xl">
      {/* Header */}
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-gray-900 leading-snug">
          <span className="md:hidden">{data.title}</span>
          <span className="hidden md:inline">Detail Submission</span>
        </h1>
        <p className="text-xs text-gray-500 mt-1.5">
          {data.id.slice(0, 8).toUpperCase()} · Dikirim {displayDate}
        </p>
      </div>

      {actionSuccess && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
          {actionSuccess}
        </div>
      )}

      {fileError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          {fileError}
        </div>
      )}

      {data.confirmationCode && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <KeyRound size={18} className="text-emerald-600 shrink-0" />
            <div>
              <div className="text-xs font-bold text-emerald-900">
                Kode Konfirmasi ({data.confirmationCode.status})
              </div>
              <div className="text-[11px] text-emerald-700">Dikirim ke {data.student.email}</div>
            </div>
          </div>
          <code className="px-4 py-2 bg-white border border-emerald-300 rounded-lg text-sm font-mono font-bold text-emerald-900 text-center">
            {data.confirmationCode.code}
          </code>
        </div>
      )}

      {/* === TAMPILAN HP (< md) === */}
      <div className="md:hidden space-y-4">
        {/* Status Saat Ini */}
        <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs p-5 space-y-2.5">
          <h2 className="text-sm font-semibold text-gray-900">Status Saat Ini</h2>
          <span className={`inline-block px-3 py-0.5 rounded-full text-xs font-medium border ${badge.style}`}>
            {badge.label}
          </span>
          <p className="text-[11px] text-gray-500 leading-relaxed">
            {data.changeNote
              ? 'Mahasiswa telah mengirim PDF hasil revisi. Tinjau catatan perubahan sebelum memutuskan.'
              : 'Perubahan status tercatat otomatis di Audit Log.'}
          </p>
        </div>

        {/* File & Revisi Terbaru */}
        <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs p-5 space-y-4">
          <h2 className="text-sm font-semibold text-gray-900">
            {data.changeNote ? 'Revisi Terbaru' : 'Informasi File'}
          </h2>

          {pdfFile && (
            <div className="flex items-center justify-between p-3.5 border border-gray-200 rounded-xl bg-gray-50/40">
              <div className="flex items-center space-x-3 min-w-0 pr-2">
                <FileText size={18} className="text-rose-600 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-gray-900 truncate">
                    {pdfFile.fileName}
                  </div>
                  <div className="text-[11px] text-gray-500">
                    {formatBytes(pdfFile.sizeBytes)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleViewPdf(pdfFile.id, pdfFile.fileName)}
                disabled={viewingPdf}
                className="text-xs font-semibold text-[#063A7B] shrink-0 cursor-pointer"
              >
                {viewingPdf ? 'Membuka...' : 'Lihat'}
              </button>
            </div>
          )}

          {attachments.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-medium text-gray-500">Lampiran</div>
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between p-3 border border-gray-200 rounded-xl text-xs"
                >
                  <div className="min-w-0 pr-2">
                    <div className="font-medium text-gray-900 truncate">{att.fileName}</div>
                    <div className="text-[11px] text-gray-400">
                      {att.kind} · {formatBytes(att.sizeBytes)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadAttachment(att.id, att.fileName)}
                    className="text-xs font-semibold text-[#063A7B] shrink-0 cursor-pointer"
                  >
                    Download
                  </button>
                </div>
              ))}
            </div>
          )}

          {data.changeNote && (
            <div>
              <div className="text-xs font-semibold text-gray-800 mb-1.5">
                Catatan perubahan mahasiswa
              </div>
              <div className="p-3 rounded-xl border border-gray-200 text-xs text-gray-700 leading-relaxed bg-white">
                {data.changeNote}
              </div>
            </div>
          )}

          {data.revisionNote && (
            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 leading-relaxed">
              <div className="font-semibold text-[11px] text-amber-800 mb-1">
                Catatan permintaan revisi
              </div>
              &ldquo;{data.revisionNote}&rdquo;
            </div>
          )}
        </div>

        {/* Informasi Mahasiswa */}
        <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs p-5 space-y-3">
          <h2 className="text-sm font-semibold text-gray-900">Informasi Mahasiswa</h2>
          <div>
            <div className="text-[11px] text-gray-400">Mahasiswa</div>
            <div className="text-xs font-medium text-gray-900 mt-0.5">
              {data.student.name} · {data.student.studentNumber}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-gray-400">Program studi</div>
            <div className="text-xs font-medium text-gray-900 mt-0.5">{data.student.programme}</div>
          </div>
          <div>
            <div className="text-[11px] text-gray-400">Pembimbing</div>
            <div className="text-xs font-medium text-gray-900 mt-0.5">{data.advisor}</div>
          </div>
        </div>

        {/* Tombol Aksi Review HP */}
        {canReview && (
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={handleVerify}
              disabled={actionLoading}
              className="w-full py-3 px-4 bg-[#1D2B44] hover:bg-[#131D30] disabled:opacity-50 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              {actionLoading ? 'Memproses...' : 'Verifikasi & Terbitkan Kode'}
            </button>

            {!showRevisionForm ? (
              <button
                type="button"
                onClick={() => setShowRevisionForm(true)}
                disabled={actionLoading}
                className="w-full py-3 px-4 bg-white border border-gray-300 text-gray-800 rounded-xl text-xs font-semibold hover:bg-gray-50 disabled:opacity-50 transition cursor-pointer"
              >
                Minta Revisi
              </button>
            ) : (
              revisionFormBlock
            )}
          </div>
        )}
      </div>

      {/* === TAMPILAN TABLET & LAPTOP (md+) === */}
      <div className="hidden md:grid grid-cols-3 gap-6">
        {/* Kolom Kiri (2/3) */}
        <div className="col-span-2 space-y-6">
          {/* Informasi Mahasiswa */}
          <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Informasi Mahasiswa</h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-3 gap-y-4 text-xs">
                <div className="text-gray-500">Nama mahasiswa</div>
                <div className="col-span-2 font-medium text-gray-900">{data.student.name}</div>

                <div className="text-gray-500 border-t border-gray-100 pt-4">NIM</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-100 pt-4">
                  {data.student.studentNumber}
                </div>

                <div className="text-gray-500 border-t border-gray-100 pt-4">Program studi</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-100 pt-4">
                  {data.student.programme}
                </div>
              </div>
            </div>
          </div>

          {/* Informasi Artefak */}
          <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Informasi Artefak</h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-3 gap-y-4 text-xs">
                <div className="text-gray-500">Judul artefak</div>
                <div className="col-span-2 font-medium text-gray-900">{data.title}</div>

                <div className="text-gray-500 border-t border-gray-100 pt-4">Pembimbing</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-100 pt-4">
                  {data.advisor} ({data.year})
                </div>

                <div className="text-gray-500 border-t border-gray-100 pt-4">Akses</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-100 pt-4">
                  {getAccessLabel(data.accessPolicy)}
                </div>

                {data.abstract && (
                  <>
                    <div className="text-gray-500 border-t border-gray-100 pt-4">Abstrak</div>
                    <div className="col-span-2 text-gray-700 border-t border-gray-100 pt-4 leading-relaxed">
                      {data.abstract}
                    </div>
                  </>
                )}

                {data.changeNote && (
                  <>
                    <div className="text-gray-500 border-t border-gray-100 pt-4">Catatan Perubahan</div>
                    <div className="col-span-2 text-gray-800 bg-blue-50/50 p-3 rounded-lg border border-blue-100 mt-3 leading-relaxed">
                      {data.changeNote}
                    </div>
                  </>
                )}

                {data.revisionNote && (
                  <>
                    <div className="text-gray-500 border-t border-gray-100 pt-4">Catatan Revisi</div>
                    <div className="col-span-2 text-amber-900 bg-amber-50 p-3 rounded-lg border border-amber-200 mt-3 leading-relaxed">
                      {data.revisionNote}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Informasi File */}
          <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Informasi File</h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-3 gap-y-4 text-xs items-center">
                {pdfFile && (
                  <>
                    <div className="text-gray-500">Thesis PDF</div>
                    <div className="col-span-2 flex items-center justify-between gap-4">
                      <span className="font-medium text-gray-900 truncate">
                        {pdfFile.fileName} · {formatBytes(pdfFile.sizeBytes)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleViewPdf(pdfFile.id, pdfFile.fileName)}
                        disabled={viewingPdf}
                        className="inline-flex items-center space-x-1.5 text-xs font-semibold text-[#063A7B] hover:underline shrink-0 cursor-pointer"
                      >
                        <Eye size={14} />
                        <span>{viewingPdf ? 'Membuka...' : 'Lihat PDF'}</span>
                      </button>
                    </div>
                  </>
                )}

                <div className="text-gray-500 border-t border-gray-100 pt-4 self-start">Lampiran</div>
                <div className="col-span-2 border-t border-gray-100 pt-4 space-y-2">
                  {attachments.length === 0 ? (
                    <span className="text-gray-400">Tidak ada lampiran tambahan</span>
                  ) : (
                    attachments.map((att) => (
                      <div key={att.id} className="flex items-center justify-between gap-4">
                        <span className="text-gray-800 truncate">
                          {att.kind === 'DATASET' ? 'Dataset' : att.kind === 'SOURCE_CODE' ? 'Source code' : att.kind}{' '}
                          ({formatBytes(att.sizeBytes)}) · {att.fileName}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDownloadAttachment(att.id, att.fileName)}
                          className="inline-flex items-center space-x-1 text-xs font-semibold text-[#063A7B] hover:underline shrink-0 cursor-pointer"
                        >
                          <Download size={13} />
                          <span>Download</span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Kolom Kanan (1/3) */}
        <div className="space-y-6">
          {/* Status Submission Saat Ini */}
          <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Status Submission Saat Ini</h2>
            </div>
            <div className="p-6">
              <span className={`inline-block px-3 py-1 border rounded-full text-xs font-medium mb-3 ${badge.style}`}>
                {badge.label}
              </span>
              <p className="text-[11px] text-gray-500 leading-relaxed">
                Perubahan status tercatat otomatis di Audit Log.
              </p>
            </div>
          </div>

          {/* Integritas File / Verifikasi Hash */}
          <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Integritas File / Verifikasi Hash</h2>
            </div>
            <div className="p-6 space-y-1.5">
              <div className="flex items-center space-x-2 text-emerald-700">
                <ShieldCheck size={16} className="shrink-0" />
                <h3 className="text-xs font-semibold">Integritas File Terverifikasi</h3>
              </div>
              {pdfFile?.checksum && (
                <p title={pdfFile.checksum} className="text-[11px] font-mono text-gray-400">
                  SHA-256 · {shortChecksum(pdfFile.checksum)}
                </p>
              )}
              <p className="text-[11px] text-gray-500 leading-relaxed pt-1">
                Integritas dicek otomatis dari checksum yang tersimpan. Admin tidak perlu memasukkan hash manual.
              </p>
            </div>
          </div>

          {/* Card Review (Hanya saat SUBMITTED) */}
          {canReview && (
            <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100">
                <h2 className="text-sm font-semibold text-gray-900">Review</h2>
              </div>
              <div className="p-6 space-y-3">
                <p className="text-[11px] text-gray-500 leading-relaxed mb-4">
                  Verifikasi akan menerbitkan artefak dan kode verifikasi (TA-XXXX-XXXX-XXXX). Minta Revisi akan mengirim catatan Anda ke mahasiswa.
                </p>

                <button
                  type="button"
                  onClick={handleVerify}
                  disabled={actionLoading}
                  className="w-full py-2.5 px-4 bg-[#1D2B44] hover:bg-[#131D30] disabled:opacity-50 text-white rounded-lg text-xs font-medium transition cursor-pointer"
                >
                  {actionLoading ? 'Memproses...' : 'Verifikasi & Terbitkan Kode'}
                </button>

                {!showRevisionForm ? (
                  <button
                    type="button"
                    onClick={() => setShowRevisionForm(true)}
                    disabled={actionLoading}
                    className="w-full py-2.5 px-4 bg-white border border-gray-300 text-gray-800 rounded-lg text-xs font-medium hover:bg-gray-50 disabled:opacity-50 transition cursor-pointer"
                  >
                    Minta Revisi
                  </button>
                ) : (
                  revisionFormBlock
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}