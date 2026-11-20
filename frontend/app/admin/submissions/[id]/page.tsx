'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Download, CheckCircle2, RotateCcw, KeyRound } from 'lucide-react';
import {
  downloadSubmissionFile,
  fetchSubmissionDetail,
  formatBytes,
  getStatusBadge,
  SubmissionDetail,
} from '../../../../lib/submissions';
import { requestSubmissionRevision, verifySubmission } from '../../../../lib/admin';
import { ApiError } from '../../../../lib/api';

export default function AdminSubmissionDetail() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [data, setData] = useState<SubmissionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // State untuk modal/form Request Revision
  const [showRevisionForm, setShowRevisionForm] = useState(false);
  const [revisionNote, setRevisionNote] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionSuccess, setActionSuccess] = useState('');

  const loadDetail = async () => {
    try {
      setLoading(true);
      const res = await fetchSubmissionDetail(id);
      setData(res);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Failed to load submission detail.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) loadDetail();
  }, [id]);

  const handleDownload = async (fileId: string) => {
    try {
      const res = await downloadSubmissionFile(id, fileId);
      window.open(res.url, '_blank');
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Download failed.');
    }
  };

  const handleVerify = async () => {
    if (!confirm('Verify this submission and issue a confirmation code to the student?')) return;
    setActionLoading(true);
    setActionSuccess('');
    try {
      const res = await verifySubmission(id);
      setActionSuccess(
        `Submission verified! Confirmation code ${res.confirmationCode.code} issued${
          res.emailSent ? ' and sent via email.' : '.'
        }`
      );
      await loadDetail();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Verification failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (revisionNote.trim().length < 10) {
      alert('Revision note must be at least 10 characters.');
      return;
    }
    setActionLoading(true);
    setActionSuccess('');
    try {
      await requestSubmissionRevision(id, revisionNote.trim());
      setShowRevisionForm(false);
      setRevisionNote('');
      setActionSuccess('Revision requested. Submission returned to student.');
      await loadDetail();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to request revision.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-xs text-gray-500">Loading submission detail...</div>;
  }

  if (errorMsg || !data) {
    return <div className="p-8 text-xs text-red-600">{errorMsg || 'Submission not found.'}</div>;
  }

  const badge = getStatusBadge(data.status);
  const canReview = data.status === 'SUBMITTED';

  return (
    <div className="p-8 space-y-6 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Submission Detail</h1>
        <p className="text-xs text-gray-500 mt-2">
          ID {data.id.slice(0, 8)} • Updated{' '}
          {new Date(data.updatedAt).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
          })}
        </p>
      </div>

      {actionSuccess && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
          {actionSuccess}
        </div>
      )}

      {data.confirmationCode && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <KeyRound size={18} className="text-emerald-600" />
            <div>
              <div className="text-xs font-bold text-emerald-900">
                Issued Confirmation Code ({data.confirmationCode.status})
              </div>
              <div className="text-[11px] text-emerald-700">Sent to {data.student.email}</div>
            </div>
          </div>
          <code className="px-4 py-2 bg-white border border-emerald-300 rounded-lg text-sm font-mono font-bold text-emerald-900">
            {data.confirmationCode.code}
          </code>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column (2/3) */}
        <div className="md:col-span-2 space-y-6">
          {/* Student Information */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Student Information</h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-3 gap-y-4 text-xs">
                <div className="text-gray-500">Student name</div>
                <div className="col-span-2 font-medium text-gray-900">{data.student.name}</div>

                <div className="text-gray-500 border-t border-gray-50 pt-4">Student ID (NIM)</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-50 pt-4">
                  {data.student.studentNumber}
                </div>

                <div className="text-gray-500 border-t border-gray-50 pt-4">Programme</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-50 pt-4">
                  {data.student.programme}
                </div>
              </div>
            </div>
          </div>

          {/* Artifact Information */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Artifact Information</h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-3 gap-y-4 text-xs">
                <div className="text-gray-500">Artifact title</div>
                <div className="col-span-2 font-medium text-gray-900">{data.title}</div>

                <div className="text-gray-500 border-t border-gray-50 pt-4">Supervisor</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-50 pt-4">
                  {data.advisor} ({data.year})
                </div>

                <div className="text-gray-500 border-t border-gray-50 pt-4">Access Policy</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-50 pt-4">
                  {data.accessPolicy}
                </div>

                {data.abstract && (
                  <>
                    <div className="text-gray-500 border-t border-gray-50 pt-4">Abstract</div>
                    <div className="col-span-2 text-gray-700 border-t border-gray-50 pt-4 leading-relaxed">
                      {data.abstract}
                    </div>
                  </>
                )}

                {data.revisionNote && (
                  <>
                    <div className="text-gray-500 border-t border-gray-50 pt-4">Last Revision Note</div>
                    <div className="col-span-2 text-orange-700 bg-orange-50 p-2.5 rounded border border-orange-100 border-t pt-2.5">
                      {data.revisionNote}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* File Information */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Uploaded Files ({data.files.length})</h2>
            </div>
            <div className="divide-y divide-gray-100">
              {data.files.map((f) => (
                <div key={f.id} className="p-6 flex items-center justify-between text-xs">
                  <div className="space-y-1">
                    <div className="font-semibold text-gray-900">{f.fileName}</div>
                    <div className="text-[11px] text-gray-500">
                      {f.kind} • {formatBytes(f.sizeBytes)}
                    </div>
                    {f.checksum && (
                      <div className="text-[10px] font-mono text-gray-400">SHA-256: {f.checksum}</div>
                    )}
                  </div>
                  <button
                    onClick={() => handleDownload(f.id)}
                    className="flex items-center space-x-1.5 bg-white border border-gray-200 text-gray-700 px-3 py-1.5 rounded-md text-xs font-medium hover:bg-gray-50 transition shrink-0"
                  >
                    <Download size={14} />
                    <span>Inspect / Download</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column (1/3) */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Current Submission Status</h2>
            </div>
            <div className="p-6">
              <span className={`inline-block px-3 py-1 border rounded-full text-xs font-medium mb-4 ${badge.style}`}>
                {badge.label}
              </span>
              <p className="text-[11px] text-gray-500 leading-relaxed">
                Status changes and confirmation codes are recorded automatically in the Audit Log.
              </p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">File Integrity / Hash Verification</h2>
            </div>
            <div className="p-6">
              <h3 className="text-xs font-semibold text-emerald-700">SHA-256 Computed</h3>
              <p className="text-[11px] text-gray-500 leading-relaxed mt-2">
                Integrity is automatically computed from the stored MinIO object when submitted.
              </p>
            </div>
          </div>

          {/* Action Buttons (Hanya muncul saat status SUBMITTED) */}
          {canReview && (
            <div className="space-y-3">
              <button
                onClick={handleVerify}
                disabled={actionLoading}
                className="w-full flex items-center space-x-2 bg-[#273E54] text-white px-4 py-3 rounded-md text-xs font-medium hover:bg-[#1A2D40] disabled:opacity-50 transition pl-5"
              >
                <CheckCircle2 size={15} />
                <span>{actionLoading ? 'Processing...' : 'Verify & Issue Code'}</span>
              </button>

              {!showRevisionForm ? (
                <button
                  onClick={() => setShowRevisionForm(true)}
                  disabled={actionLoading}
                  className="w-full flex items-center space-x-2 bg-[#8B2C30] text-white px-4 py-3 rounded-md text-xs font-medium hover:bg-[#6D1F23] disabled:opacity-50 transition pl-5"
                >
                  <RotateCcw size={15} />
                  <span>Request Revision</span>
                </button>
              ) : (
                <form
                  onSubmit={handleRequestRevision}
                  className="bg-white p-4 rounded-xl border border-rose-200 space-y-3 shadow-sm"
                >
                  <label className="block text-xs font-semibold text-gray-800">
                    Revision Note (min. 10 characters)
                  </label>
                  <textarea
                    rows={3}
                    value={revisionNote}
                    onChange={(e) => setRevisionNote(e.target.value)}
                    placeholder="Explain what the student needs to fix..."
                    className="w-full p-2.5 text-xs border border-gray-200 rounded-md text-gray-900"
                    required
                  />
                  <div className="flex space-x-2">
                    <button
                      type="submit"
                      disabled={actionLoading}
                      className="flex-1 bg-[#8B2C30] text-white py-2 rounded-md text-xs font-medium hover:bg-[#6D1F23]"
                    >
                      Send Revision Note
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowRevisionForm(false)}
                      className="px-3 py-2 border border-gray-200 rounded-md text-xs text-gray-600 hover:bg-gray-50"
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
  );
}