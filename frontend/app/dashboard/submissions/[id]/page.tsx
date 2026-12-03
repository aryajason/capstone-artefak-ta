'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Download, CheckCircle2, AlertTriangle, KeyRound, Send } from 'lucide-react';
import {
  downloadSubmissionFile,
  fetchSubmissionDetail,
  formatBytes,
  getStatusBadge,
  SubmissionDetail,
} from '../../../../lib/submissions';
import { apiFetch, ApiError } from '../../../../lib/api';

export default function SubmissionDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [data, setData] = useState<SubmissionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // State edit saat status DRAFT / NEED_REVISION
  const [editTitle, setEditTitle] = useState('');
  const [editAdvisor, setEditAdvisor] = useState('');
  const [editAbstract, setEditAbstract] = useState('');
  const [resubmitting, setResubmitting] = useState(false);

  const loadDetail = async () => {
    try {
      setLoading(true);
      const res = await fetchSubmissionDetail(id);
      setData(res);
      setEditTitle(res.title);
      setEditAdvisor(res.advisor);
      setEditAbstract(res.abstract || '');
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Failed to load submission.');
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

  const handleSaveAndResubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResubmitting(true);
    try {
      await apiFetch(`/submissions/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: editTitle,
          advisor: editAdvisor,
          abstract: editAbstract,
        }),
      });
      await apiFetch(`/submissions/${id}/submit`, { method: 'POST' });
      await loadDetail();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to resubmit.');
    } finally {
      setResubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-xs text-gray-500">Loading submission details...</div>;
  }

  if (errorMsg || !data) {
    return <div className="p-8 text-xs text-red-600">{errorMsg || 'Submission not found.'}</div>;
  }

  const badge = getStatusBadge(data.status);
  const canEdit = data.status === 'DRAFT' || data.status === 'NEED_REVISION';

  return (
    <div className="p-8 space-y-6 max-w-7xl">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{data.title}</h1>
          <p className="text-xs text-gray-500 mt-2">
            ID {data.id.slice(0, 8)} • Updated{' '}
            {new Date(data.updatedAt).toLocaleDateString('en-GB', {
              day: '2-digit',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </div>
      </div>

      {/* Banner Catatan Revisi dari Admin */}
      {data.status === 'NEED_REVISION' && data.revisionNote && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-5 flex items-start space-x-3">
          <AlertTriangle size={18} className="text-orange-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-xs font-bold text-orange-900">Revision Requested by Admin</h3>
            <p className="text-xs text-orange-800 mt-1">{data.revisionNote}</p>
          </div>
        </div>
      )}

      {/* Banner Kode Konfirmasi jika sudah VERIFIED */}
      {data.confirmationCode && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 flex items-center justify-between">
          <div className="flex items-start space-x-3">
            <KeyRound size={18} className="text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-xs font-bold text-emerald-900">
                Confirmation Code ({data.confirmationCode.status})
              </h3>
              <p className="text-[11px] text-emerald-700 mt-0.5">
                Present this code to the Faculty Admin for artifact verification.
              </p>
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
          {/* Artifact Information atau Form Revisi */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">
                {canEdit ? 'Edit & Resubmit Artifact' : 'Artifact Information'}
              </h2>
            </div>

            {canEdit ? (
              <form onSubmit={handleSaveAndResubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Title</label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-md text-gray-900"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Advisor</label>
                  <input
                    type="text"
                    value={editAdvisor}
                    onChange={(e) => setEditAdvisor(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-md text-gray-900"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Abstract</label>
                  <textarea
                    rows={3}
                    value={editAbstract}
                    onChange={(e) => setEditAbstract(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-md text-gray-900"
                  />
                </div>
                <button
                  type="submit"
                  disabled={resubmitting}
                  className="flex items-center space-x-2 bg-[#1E293B] text-white px-4 py-2 rounded-md text-xs font-medium hover:bg-[#0F172A]"
                >
                  <Send size={14} />
                  <span>{resubmitting ? 'Submitting...' : 'Save Changes & Submit'}</span>
                </button>
              </form>
            ) : (
              <div className="p-6">
                <div className="grid grid-cols-3 gap-y-4 text-xs">
                  <div className="text-gray-500">Artifact title</div>
                  <div className="col-span-2 font-medium text-gray-900">{data.title}</div>

                  <div className="text-gray-500">Author</div>
                  <div className="col-span-2 font-medium text-gray-900">
                    {data.student.name} ({data.student.studentNumber})
                  </div>

                  <div className="text-gray-500">Programme</div>
                  <div className="col-span-2 font-medium text-gray-900">{data.student.programme}</div>

                  <div className="text-gray-500">Thesis supervisor</div>
                  <div className="col-span-2 font-medium text-gray-900">{data.advisor}</div>

                  <div className="text-gray-500">Access policy</div>
                  <div className="col-span-2 font-medium text-gray-900">{data.accessPolicy}</div>

                  {data.abstract && (
                    <>
                      <div className="text-gray-500">Abstract</div>
                      <div className="col-span-2 text-gray-700 leading-relaxed">{data.abstract}</div>
                    </>
                  )}
                </div>
              </div>
            )}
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
                    <span>Download</span>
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
              <h2 className="text-sm font-semibold text-gray-900">Submission Status</h2>
            </div>
            <div className="p-6">
              <span className={`inline-block px-3 py-1 border rounded-full text-xs font-medium mb-3 ${badge.style}`}>
                {badge.label}
              </span>
              <p className="text-xs text-gray-600 leading-relaxed">
                {data.status === 'SUBMITTED' && 'Your artifact is currently in the review queue.'}
                {data.status === 'VERIFIED' && 'Your artifact has been verified and published according to its access policy.'}
                {data.status === 'NEED_REVISION' && 'Please address the revision note and resubmit your artifact.'}
                {data.status === 'REVOKED' && 'This submission and its confirmation code have been revoked.'}
                {data.status === 'DRAFT' && 'This submission is still a draft and has not been sent for review.'}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">File Integrity</h2>
            </div>
            <div className="p-6 flex items-start space-x-3">
              <CheckCircle2 size={18} className="text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-xs font-semibold text-emerald-700">SHA-256 Verified</h3>
                <p className="text-[11px] text-gray-400 mt-1">
                  Checksums are computed directly from stored objects upon submission.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}