'use client';

import { useState } from 'react';
import {
  Search,
  XCircle,
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  revokeConfirmationCode,
  verifyConfirmationCode,
  VerifyCodeResult,
} from '../../lib/repository';
import { ApiError } from '../../lib/api';

export default function VerifyArtifactPage() {
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'found' | 'not_found'>('idle');
  const [result, setResult] = useState<VerifyCodeResult | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // State Modal / Bottom Sheet Revoke
  const [showRevokeModal, setShowRevokeModal] = useState(false);
  const [revokeReason, setRevokeReason] = useState('');
  const [revoking, setRevoking] = useState(false);
  const [revokeError, setRevokeError] = useState('');

  const handleVerify = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return;

    setStatus('loading');
    setErrorMsg('');
    setResult(null);
    setShowRevokeModal(false);

    try {
      const data = await verifyConfirmationCode(cleaned);
      setResult(data);
      setStatus('found');
    } catch (err) {
      if (err instanceof ApiError && (err.code === 'NOT_FOUND' || err.code === 'CODE_NOT_FOUND')) {
        setStatus('not_found');
      } else {
        setStatus('idle');
        setErrorMsg(err instanceof ApiError ? err.message : 'Gagal memeriksa kode konfirmasi.');
      }
    }
  };

  const handleRevoke = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!result) return;
    if (revokeReason.trim().length < 10) {
      setRevokeError('Alasan pencabutan minimal 10 karakter.');
      return;
    }
    setRevokeError('');
    setRevoking(true);
    try {
      await revokeConfirmationCode(result.code.code, revokeReason.trim());
      setShowRevokeModal(false);
      setRevokeReason('');
      await handleVerify();
    } catch (err) {
      setRevokeError(err instanceof ApiError ? err.message : 'Gagal mencabut kode konfirmasi.');
    } finally {
      setRevoking(false);
    }
  };

  const isCodeActive = result?.valid && result.code.status === 'ACTIVE';

  return (
    <div className="p-5 md:p-8 space-y-4 md:space-y-6 max-w-8xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Verifikasi Kode</h1>
        <p className="text-xs text-gray-500 mt-1">
          Cek kode verifikasi artefak thesis yang diterbitkan repository.
        </p>
      </div>

      {/* Card: Cek kode verifikasi */}
      <form
        onSubmit={handleVerify}
        className="bg-white rounded-xl border border-gray-200/80 shadow-xs p-5 md:p-6 space-y-3"
      >
        <h2 className="hidden md:block text-sm font-semibold text-gray-900">Cek kode verifikasi</h2>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                if (status !== 'idle') setStatus('idle');
              }}
              placeholder="TA-XXXX-XXXX-XXXX"
              className={`w-full pl-10 pr-4 py-2.5 text-xs md:text-sm font-mono uppercase text-gray-900 border rounded-lg focus:outline-none focus:ring-1 transition ${
                status === 'not_found'
                  ? 'border-red-300 focus:border-red-400 focus:ring-red-300'
                  : 'border-gray-200 focus:border-[#063A7B] focus:ring-[#063A7B]'
              }`}
            />
          </div>
          <button
            type="submit"
            disabled={status === 'loading'}
            className="w-full sm:w-auto bg-[#1D2B44] hover:bg-[#131D30] disabled:opacity-50 text-white px-5 py-3 sm:py-2.5 rounded-xl sm:rounded-lg text-xs font-semibold transition cursor-pointer shrink-0"
          >
            {status === 'loading' ? 'Memeriksa...' : 'Cek kode'}
          </button>
        </div>

        <p className="text-[11px] text-gray-400">
          Format: TA-XXXX-XXXX-XXXX. Kode diterbitkan saat admin memverifikasi artefak.
        </p>

        {errorMsg && <p className="text-xs text-red-600 pt-1">{errorMsg}</p>}
      </form>

      {/* Not Found State */}
      {status === 'not_found' && (
        <div className="bg-red-50 rounded-xl border border-red-200 p-4 md:p-5 flex items-start space-x-3">
          <XCircle size={20} className="text-red-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-xs font-bold text-red-900">Kode tidak ditemukan</h3>
            <p className="text-xs text-red-700 mt-0.5">
              Tidak ada catatan artefak yang cocok dengan <span className="font-mono font-semibold">{code}</span>. Periksa kembali kode dan coba lagi.
            </p>
          </div>
        </div>
      )}

      {/* Found State (ACTIVE atau REVOKED) */}
      {status === 'found' && result && (
        <div className="space-y-4 md:space-y-5">
          {isCodeActive ? (
            <div className="bg-emerald-50 rounded-xl border border-emerald-200 p-4 md:p-5 flex items-start space-x-3">
              <CheckCircle2 size={20} className="text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-xs font-bold text-emerald-900">Kode valid</h3>
                <p className="text-xs text-emerald-700 mt-0.5">
                  Artefak ini diverifikasi pada{' '}
                  {new Date(result.code.createdAt).toLocaleDateString('id-ID', {
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric',
                  })}{' '}
                  dan kodenya aktif.
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-rose-50 rounded-xl border border-rose-200 p-4 md:p-5 flex items-start space-x-3">
              <XCircle size={20} className="text-rose-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-xs font-bold text-rose-900">Kode ini sudah dicabut</h3>
                <p className="text-xs text-rose-700 mt-0.5">
                  Artefak ini tidak lagi terverifikasi. Lihat alasannya di bawah.
                </p>
              </div>
            </div>
          )}

          {/* Grid 2 Kolom: Artefak (2/3) + Status kode (1/3) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
            <div className="md:col-span-2 bg-white rounded-xl border border-gray-200/80 shadow-xs overflow-hidden">
              <div className="px-5 md:px-6 py-3.5 md:py-4 border-b border-gray-100">
                <h2 className="text-sm font-semibold text-gray-900">Artefak</h2>
              </div>
              <div className="p-5 md:p-6 space-y-3.5 md:space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-0.5 sm:gap-1">
                  <div className="text-[11px] sm:text-xs text-gray-400">Judul</div>
                  <div className="sm:col-span-2 font-medium text-gray-900 leading-snug">
                    {result.submission.title}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-0.5 sm:gap-1 md:border-t md:border-gray-100 md:pt-3.5">
                  <div className="text-[11px] sm:text-xs text-gray-400">Mahasiswa</div>
                  <div className="sm:col-span-2 font-medium text-gray-900">
                    {result.submission.student.name} · {result.submission.student.studentNumber}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-0.5 sm:gap-1 md:border-t md:border-gray-100 md:pt-3.5">
                  <div className="text-[11px] sm:text-xs text-gray-400">Program studi</div>
                  <div className="sm:col-span-2 font-medium text-gray-900">
                    {result.submission.student.programme}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-0.5 sm:gap-1 md:border-t md:border-gray-100 md:pt-3.5">
                  <div className="text-[11px] sm:text-xs text-gray-400">Pembimbing</div>
                  <div className="sm:col-span-2 font-medium text-gray-900">
                    {result.submission.advisor}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-0.5 sm:gap-1 md:border-t md:border-gray-100 md:pt-3.5">
                  <div className="text-[11px] sm:text-xs text-gray-400">Diterbitkan pada</div>
                  <div className="sm:col-span-2 font-medium text-gray-900">
                    {new Date(result.code.createdAt).toLocaleString('id-ID', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    WIB
                  </div>
                </div>
              </div>
            </div>

            {/* Card Status Kode */}
            <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs overflow-hidden">
              <div className="px-5 md:px-6 py-3.5 md:py-4 border-b border-gray-100">
                <h2 className="text-sm font-semibold text-gray-900">Status kode</h2>
              </div>
              <div className="p-5 md:p-6 space-y-4">
                <div>
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                      isCodeActive
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                  >
                    {isCodeActive ? 'Terverifikasi' : 'Dicabut'}
                  </span>
                  <div className="text-base font-mono font-bold text-gray-900 mt-2.5">
                    {result.code.code}
                  </div>
                  <div className="text-[11px] text-gray-400 mt-1">
                    {isCodeActive
                      ? `Diterbitkan ${new Date(result.code.createdAt).toLocaleDateString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}`
                      : 'Kode sudah dicabut dan tidak lagi berlaku.'}
                  </div>
                </div>

                {isCodeActive ? (
                  <div className="pt-1 space-y-3">
                    <button
                      type="button"
                      onClick={() => {
                        setRevokeError('');
                        setShowRevokeModal(true);
                      }}
                      className="w-full py-3 md:py-2.5 px-4 bg-[#991B1B] hover:bg-[#7F1D1D] text-white rounded-xl md:rounded-lg text-xs font-semibold transition cursor-pointer"
                    >
                      Cabut kode
                    </button>
                    <p className="text-[11px] text-gray-400 leading-relaxed">
                      Mencabut kode akan menandai artefak sebagai Dicabut. Mahasiswa dan admin akan diberi tahu, dan tindakan ini tercatat di Riwayat Kode.
                    </p>
                  </div>
                ) : (
                  <div className="bg-gray-50 border border-gray-200/80 rounded-lg p-3.5 text-xs space-y-1">
                    <div className="font-semibold text-gray-800 text-[11px]">Alasan</div>
                    <p className="text-gray-600 leading-relaxed">
                      {result.code.revokeReason || 'Tidak ada alasan yang dicantumkan.'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === MODAL / BOTTOM SHEET KONFIRMASI CABUT KODE === */}
      {showRevokeModal && result && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end md:items-center justify-center p-0 md:p-4">
          <div className="bg-white w-full md:max-w-md rounded-t-[24px] md:rounded-2xl shadow-xl p-6 space-y-4">
            {/* Drag handle khusus HP */}
            <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto -mt-2 mb-2 md:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div className="hidden md:flex w-10 h-10 rounded-full bg-rose-50 text-rose-600 items-center justify-center shrink-0">
                <XCircle size={20} />
              </div>
              <h3 className="text-base font-bold text-gray-900 md:hidden">
                Cabut kode ini?
              </h3>
              <button
                type="button"
                onClick={() => setShowRevokeModal(false)}
                className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer md:ml-auto"
                aria-label="Tutup modal"
              >
                <X size={18} />
              </button>
            </div>

            <div>
              <h3 className="hidden md:block text-base font-bold text-gray-900">
                Cabut kode verifikasi ini?
              </h3>
              <p className="text-xs text-gray-500 md:mt-1.5 leading-relaxed">
                <span className="font-mono font-semibold text-gray-700">{result.code.code}</span> tidak akan berlaku lagi dan artefak &ldquo;{result.submission.title}&rdquo; akan ditandai Dicabut. Tindakan ini tidak bisa dibatalkan.
              </p>
            </div>

            <form onSubmit={handleRevoke} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                  Alasan pencabutan
                </label>
                <textarea
                  rows={3}
                  value={revokeReason}
                  onChange={(e) => setRevokeReason(e.target.value)}
                  placeholder="Jelaskan alasan pencabutan kode (min. 10 karakter)..."
                  className="w-full p-3 text-xs border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:border-[#063A7B] focus:ring-1 focus:ring-[#063A7B]"
                  required
                />
                <p className="text-[11px] text-gray-400 mt-1.5">
                  Wajib · ditampilkan ke mahasiswa dan disimpan di Riwayat Kode.
                </p>
              </div>

              {revokeError && (
                <p className="text-xs text-red-600 bg-red-50 p-2 rounded border border-red-100">
                  {revokeError}
                </p>
              )}

              <div className="flex flex-col md:flex-row-reverse gap-2.5 pt-2">
                <button
                  type="submit"
                  disabled={revoking}
                  className="w-full md:w-auto px-4 py-3 md:py-2 bg-[#991B1B] hover:bg-[#7F1D1D] disabled:opacity-50 text-white rounded-xl md:rounded-lg text-xs font-semibold cursor-pointer"
                >
                  {revoking ? 'Mencabut...' : 'Cabut kode'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowRevokeModal(false)}
                  disabled={revoking}
                  className="w-full md:w-auto px-4 py-3 md:py-2 border border-gray-200 rounded-xl md:rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}