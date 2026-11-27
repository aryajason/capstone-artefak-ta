'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  XCircle,
  CheckCircle2,
  ShieldAlert,
  LogOut,
  Ban,
  ChevronDown,
} from 'lucide-react';
import { useAuth, getHomeRouteByRole } from '../../lib/auth';
import {
  revokeConfirmationCode,
  verifyConfirmationCode,
  VerifyCodeResult,
} from '../../lib/repository';
import { formatBytes } from '../../lib/submissions';
import { ApiError } from '../../lib/api';

export default function VerifyArtifactPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const [code, setCode] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'found' | 'not_found'>('idle');
  const [result, setResult] = useState<VerifyCodeResult | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // State Revoke
  const [showRevokeForm, setShowRevokeForm] = useState(false);
  const [revokeReason, setRevokeReason] = useState('');
  const [revoking, setRevoking] = useState(false);

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.replace('/auth?from=/verify');
      } else if (user.role !== 'FACULTY_ADMIN' && user.role !== 'ADMIN') {
        router.replace(getHomeRouteByRole(user.role));
      }
    }
  }, [user, loading, router]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (loading || !user || (user.role !== 'FACULTY_ADMIN' && user.role !== 'ADMIN')) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] text-xs text-gray-500">
        Loading verification portal...
      </div>
    );
  }

  const initials = (user.name || user.email)
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const handleVerify = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return;

    setStatus('loading');
    setErrorMsg('');
    setResult(null);
    setShowRevokeForm(false);

    try {
      const data = await verifyConfirmationCode(cleaned);
      setResult(data);
      setStatus('found');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'NOT_FOUND') {
        setStatus('not_found');
      } else {
        setStatus('idle');
        setErrorMsg(err instanceof ApiError ? err.message : 'Failed to verify confirmation code.');
      }
    }
  };

  const handleRevoke = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!result) return;
    if (revokeReason.trim().length < 10) {
      alert('Revoke reason must be at least 10 characters.');
      return;
    }
    setRevoking(true);
    try {
      await revokeConfirmationCode(result.code.code, revokeReason.trim());
      setShowRevokeForm(false);
      setRevokeReason('');
      await handleVerify();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to revoke confirmation code.');
    } finally {
      setRevoking(false);
    }
  };

  const isCodeActive = result?.valid && result.code.status === 'ACTIVE';

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-gray-800 font-sans flex flex-col">
      {/* Header */}
      <header className="flex justify-between items-center px-6 md:px-8 py-3.5 bg-white border-b border-gray-100">
        <div className="flex items-center space-x-3">
          <div className="bg-[#063970] text-white font-extrabold px-2.5 py-1.5 rounded-lg text-xs">
            DIKE
          </div>
          <div>
            <h2 className="font-semibold text-xs leading-tight text-gray-900">
              Universitas Gadjah Mada
            </h2>
            <p className="text-[10px] text-gray-400">Faculty Verification Portal</p>
          </div>
        </div>

        {/* Dropdown Akun Faculty Admin */}
        <div className="relative text-xs" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex items-center space-x-2.5 px-2.5 py-1.5 rounded-lg hover:bg-gray-50 transition"
          >
            <span className="hidden sm:inline text-gray-700 font-medium">
              {user.name || user.email}
            </span>
            <div className="w-7 h-7 rounded-full bg-[#063970]/10 text-[#063970] flex items-center justify-center font-bold text-xs shrink-0">
              {initials}
            </div>
            <ChevronDown
              size={14}
              className={`text-gray-400 transition-transform duration-200 ${
                menuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-gray-100 shadow-lg py-1.5 z-50">
              <div className="px-4 py-2.5 border-b border-gray-100">
                <div className="font-semibold text-xs text-gray-900 truncate">
                  {user.name || 'Faculty Admin'}
                </div>
                <div className="text-[11px] text-gray-400 truncate mt-0.5">
                  {user.email}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  logout();
                }}
                className="w-full flex items-center space-x-2.5 px-4 py-2.5 text-xs font-medium text-rose-600 hover:bg-rose-50 transition text-left"
              >
                <LogOut size={14} />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center pt-12 pb-16 px-4">
        <div className="w-full max-w-3xl flex flex-col items-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Verify Confirmation Code</h1>
          <p className="text-xs text-gray-500 mb-8 text-center">
            Enter a student&apos;s thesis artifact confirmation code (e.g. TA-8F3K-Q7XM-2PHD) to confirm authenticity.
          </p>

          {/* Verification Form */}
          <form
            onSubmit={handleVerify}
            className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 w-full mb-6"
          >
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase());
                  if (status !== 'idle') setStatus('idle');
                }}
                placeholder="TA-XXXX-XXXX-XXXX"
                className={`flex-1 px-4 py-3 text-sm font-mono uppercase text-gray-900 border rounded-lg focus:outline-none focus:ring-1 transition ${
                  status === 'not_found'
                    ? 'border-red-300 focus:ring-red-300'
                    : 'border-gray-200 focus:ring-gray-300'
                }`}
              />
              <button
                type="submit"
                disabled={status === 'loading'}
                className="bg-[#063970] text-white px-6 py-3 rounded-lg text-sm font-medium hover:bg-[#052d59] disabled:opacity-50 transition"
              >
                {status === 'loading' ? 'Checking...' : 'Verify Code'}
              </button>
            </div>
            {errorMsg && <p className="text-xs text-red-600 mt-3">{errorMsg}</p>}
          </form>

          {/* Not Found State */}
          {status === 'not_found' && (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-10 w-full flex flex-col items-center text-center">
              <XCircle size={28} className="text-red-500 mb-3 stroke-[1.5]" />
              <h3 className="text-base font-semibold text-gray-900 mb-1">Invalid confirmation code</h3>
              <p className="text-xs text-gray-500">
                No artifact record matches <span className="font-mono font-semibold">{code}</span>. Check the code and try again.
              </p>
            </div>
          )}

          {/* Found State (ACTIVE atau REVOKED) */}
          {status === 'found' && result && (
            <div className="w-full space-y-6">
              {isCodeActive ? (
                <div className="bg-emerald-50 rounded-xl border border-emerald-200 p-6 flex items-start justify-between gap-4">
                  <div className="flex items-start space-x-3">
                    <CheckCircle2 size={24} className="text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-sm font-bold text-emerald-900">
                        Confirmation Code Valid & Active ({result.code.code})
                      </h3>
                      <p className="text-xs text-emerald-700 mt-1">
                        Issued on{' '}
                        {new Date(result.code.createdAt).toLocaleString('en-GB', {
                          day: '2-digit',
                          month: 'long',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                        . Stored artifact files and SHA-256 checksums are verified.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-rose-50 rounded-xl border border-rose-200 p-6 flex items-start space-x-3">
                  <ShieldAlert size={24} className="text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-bold text-rose-900">
                      Confirmation Code Revoked ({result.code.code})
                    </h3>
                    <p className="text-xs text-rose-700 mt-1">
                      Reason: {result.code.revokeReason || 'No reason specified.'}
                    </p>
                  </div>
                </div>
              )}

              {/* Detail Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100">
                    <h2 className="text-sm font-semibold text-gray-900">Artifact & Student Information</h2>
                  </div>
                  <div className="p-6 space-y-4 text-xs">
                    <div>
                      <div className="text-gray-400 mb-1">Artifact title</div>
                      <div className="font-medium text-gray-900 leading-relaxed">{result.submission.title}</div>
                    </div>
                    <div className="border-t border-gray-50 pt-3">
                      <div className="text-gray-400 mb-1">Author & NIM</div>
                      <div className="font-medium text-gray-900">
                        {result.submission.student.name} ({result.submission.student.studentNumber})
                      </div>
                    </div>
                    <div className="border-t border-gray-50 pt-3">
                      <div className="text-gray-400 mb-1">Programme & Year</div>
                      <div className="font-medium text-gray-900">
                        {result.submission.student.programme} • {result.submission.year}
                      </div>
                    </div>
                    <div className="border-t border-gray-50 pt-3">
                      <div className="text-gray-400 mb-1">Thesis Supervisor</div>
                      <div className="font-medium text-gray-900">{result.submission.advisor}</div>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100">
                      <h2 className="text-sm font-semibold text-gray-900">
                        Verified Files ({result.submission.files.length})
                      </h2>
                    </div>
                    <div className="divide-y divide-gray-100">
                      {result.submission.files.map((f) => (
                        <div key={f.id} className="p-4 text-xs space-y-1">
                          <div className="font-medium text-gray-900">{f.fileName}</div>
                          <div className="text-[11px] text-gray-500">
                            {f.kind} • {formatBytes(f.sizeBytes)}
                          </div>
                          {f.checksum && (
                            <div className="text-[10px] font-mono text-emerald-700 break-all">
                              SHA-256: {f.checksum}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Opsi Revoke Code jika masih ACTIVE */}
                  {isCodeActive && (
                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                      {!showRevokeForm ? (
                        <button
                          onClick={() => setShowRevokeForm(true)}
                          className="flex items-center space-x-2 text-xs font-medium text-rose-600 hover:text-rose-700"
                        >
                          <Ban size={14} />
                          <span>Revoke this confirmation code</span>
                        </button>
                      ) : (
                        <form onSubmit={handleRevoke} className="space-y-3">
                          <label className="block text-xs font-semibold text-gray-800">
                            Revocation Reason (min. 10 characters)
                          </label>
                          <textarea
                            rows={2}
                            value={revokeReason}
                            onChange={(e) => setRevokeReason(e.target.value)}
                            placeholder="Reason for revoking this confirmation code..."
                            className="w-full p-2.5 text-xs border border-gray-200 rounded-md text-gray-900"
                            required
                          />
                          <div className="flex space-x-2">
                            <button
                              type="submit"
                              disabled={revoking}
                              className="bg-rose-600 text-white px-3 py-1.5 rounded text-xs font-medium hover:bg-rose-700"
                            >
                              {revoking ? 'Revoking...' : 'Confirm Revoke'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowRevokeForm(false)}
                              className="px-3 py-1.5 border border-gray-200 rounded text-xs text-gray-600 hover:bg-gray-50"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}