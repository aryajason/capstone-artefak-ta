'use client';

import { useEffect, useState } from 'react';
import { Download, CheckCircle2, Lock, Globe } from 'lucide-react';
import Link from 'next/link';
import {
  downloadPublicArtifactFile,
  fetchPublicArtifactDetail,
  PublicArtifactDetail,
} from '../lib/repository';
import { formatBytes } from '../lib/submissions';
import { useAuth } from '../lib/auth';
import { ApiError } from '../lib/api';

export function ArtifactDetailView({ id }: { id: string }) {
  const { user } = useAuth();
  const [data, setData] = useState<PublicArtifactDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    fetchPublicArtifactDetail(id)
      .then((res) => setData(res))
      .catch((err) => setErrorMsg(err instanceof ApiError ? err.message : 'Artifact not found.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleDownload = async (fileId: string) => {
    try {
      const res = await downloadPublicArtifactFile(id, fileId);
      window.open(res.url, '_blank');
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Download failed. Login may be required.');
    }
  };

  if (loading) {
    return <div className="p-8 text-xs text-gray-500 max-w-6xl mx-auto">Loading artifact detail...</div>;
  }

  if (errorMsg || !data) {
    return <div className="p-8 text-xs text-red-600 max-w-6xl mx-auto">{errorMsg || 'Artifact not found.'}</div>;
  }

  const requiresLoginToDownload = data.accessPolicy === 'INTERNAL' && !user;

  return (
    <div className="p-8 space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{data.title}</h1>
        <p className="text-xs text-gray-500 mt-2">
          Deposited by {data.student.name} • {data.student.programme} • {data.year}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          {/* Artifact Information */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Artifact Information</h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-3 gap-y-4 text-xs">
                <div className="text-gray-500">Author</div>
                <div className="col-span-2 font-medium text-gray-900">{data.student.name}</div>

                <div className="text-gray-500 border-t border-gray-50 pt-4">Programme</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-50 pt-4">
                  {data.student.programme}
                </div>

                <div className="text-gray-500 border-t border-gray-50 pt-4">Supervisor</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-50 pt-4">
                  {data.advisor}
                </div>

                {data.keywords.length > 0 && (
                  <>
                    <div className="text-gray-500 border-t border-gray-50 pt-4">Keywords</div>
                    <div className="col-span-2 font-medium text-gray-900 border-t border-gray-50 pt-4">
                      {data.keywords.join(', ')}
                    </div>
                  </>
                )}

                {data.abstract && (
                  <>
                    <div className="text-gray-500 border-t border-gray-50 pt-4">Abstract</div>
                    <div className="col-span-2 text-gray-700 border-t border-gray-50 pt-4 leading-relaxed">
                      {data.abstract}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* File Information */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
              <h2 className="text-sm font-semibold text-gray-900">Artifact Files ({data.files.length})</h2>
              {requiresLoginToDownload && (
                <Link href="/auth" className="text-xs text-blue-600 font-medium hover:underline">
                  Sign in to download internal files
                </Link>
              )}
            </div>
            <div className="divide-y divide-gray-100">
              {data.files.map((f) => (
                <div key={f.id} className="p-6 flex items-center justify-between text-xs gap-4">
                  <div className="space-y-1">
                    <div className="font-semibold text-gray-900">{f.fileName}</div>
                    <div className="text-[11px] text-gray-500">
                      {f.kind} • {formatBytes(f.sizeBytes)}
                    </div>
                    {f.checksum && (
                      <div className="text-[10px] font-mono text-gray-400 break-all">
                        SHA-256: {f.checksum}
                      </div>
                    )}
                  </div>
                  {requiresLoginToDownload ? (
                    <Link
                      href="/auth"
                      className="flex items-center space-x-1.5 bg-amber-50 border border-amber-200 text-amber-800 px-3 py-1.5 rounded-md text-xs font-medium shrink-0"
                    >
                      <Lock size={13} />
                      <span>Sign in Required</span>
                    </Link>
                  ) : (
                    <button
                      onClick={() => handleDownload(f.id)}
                      className="flex items-center space-x-1.5 bg-[#1E293B] text-white px-3.5 py-2 rounded-md text-xs font-medium hover:bg-[#0F172A] transition shrink-0"
                    >
                      <Download size={14} />
                      <span>Download</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">File Integrity</h2>
            </div>
            <div className="p-6 flex items-start space-x-3">
              <CheckCircle2 size={18} className="text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-xs font-semibold text-emerald-700">Verified Artifact</h3>
                <p className="text-[11px] text-gray-400 mt-1">
                  Verified on{' '}
                  {new Date(data.verifiedAt).toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric',
                  })}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Access Policy</h2>
            </div>
            <div className="p-6">
              {data.accessPolicy === 'PUBLIC' ? (
                <>
                  <div className="flex items-center space-x-1.5 text-xs font-semibold text-emerald-700">
                    <Globe size={14} />
                    <span>Open Access (Public)</span>
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1.5 leading-relaxed">
                    Anyone may view and download this verified artifact.
                  </p>
                </>
              ) : (
                <>
                  <div className="flex items-center space-x-1.5 text-xs font-semibold text-amber-700">
                    <Lock size={14} />
                    <span>UGM Internal Access</span>
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1.5 leading-relaxed">
                    Metadata is public, but file downloads require an authenticated UGM account.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}