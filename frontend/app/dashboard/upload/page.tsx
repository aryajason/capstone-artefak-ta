'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { CloudUpload, ShieldCheck, ArrowRight, Trash2, FileText } from 'lucide-react';
import { apiFetch, ApiError } from '../../../lib/api';
import { AccessPolicy, FileKind, formatBytes } from '../../../lib/submissions';

interface SelectedFileItem {
  file: File;
  kind: FileKind;
}

function detectDefaultKind(fileName: string): FileKind {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.pdf')) return 'DOCUMENT';
  if (lower.endsWith('.csv') || lower.endsWith('.json') || lower.endsWith('.xlsx')) return 'DATASET';
  if (lower.endsWith('.zip') || lower.endsWith('.tar.gz') || lower.endsWith('.tgz')) return 'SOURCE_CODE';
  return 'OTHER';
}

export default function UploadArtifact() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());
  const [advisor, setAdvisor] = useState('');
  const [abstractText, setAbstractText] = useState('');
  const [keywordsInput, setKeywordsInput] = useState('');
  const [accessPolicy, setAccessPolicy] = useState<AccessPolicy>('PUBLIC');
  const [selectedFiles, setSelectedFiles] = useState<SelectedFileItem[]>([]);

  const [statusStep, setStatusStep] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const incoming = Array.from(e.target.files).map((f) => ({
      file: f,
      kind: detectDefaultKind(f.name),
    }));
    setSelectedFiles((prev) => [...prev, ...incoming].slice(0, 10));
    e.target.value = '';
  };

  const updateFileKind = (idx: number, kind: FileKind) => {
    setSelectedFiles((prev) => prev.map((item, i) => (i === idx ? { ...item, kind } : item)));
  };

  const removeFile = (idx: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (selectedFiles.length === 0) {
      setErrorMsg('Please attach at least one file (minimum one DOCUMENT .pdf).');
      return;
    }

    if (!selectedFiles.some((f) => f.kind === 'DOCUMENT')) {
      setErrorMsg('At least one file must have the type DOCUMENT (.pdf).');
      return;
    }

    setIsSubmitting(true);

    try {
      // Langkah 1: Buat Draft Submission
      setStatusStep('Creating submission draft...');
      const keywords = keywordsInput
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);

      const draft = await apiFetch<{ id: string }>('/submissions', {
        method: 'POST',
        body: JSON.stringify({
          title,
          year: Number(year),
          advisor,
          abstract: abstractText || undefined,
          keywords,
          accessPolicy,
        }),
      });

      // Langkah 2: Minta Presigned URL & Upload Langsung ke MinIO untuk tiap file
      for (let i = 0; i < selectedFiles.length; i++) {
        const { file, kind } = selectedFiles[i];
        setStatusStep(`Uploading file ${i + 1}/${selectedFiles.length}: ${file.name}...`);

        const presigned = await apiFetch<{
          upload: { url: string; headers?: Record<string, string> };
        }>(`/submissions/${draft.id}/files`, {
          method: 'POST',
          body: JSON.stringify({
            kind,
            fileName: file.name,
            mimeType: file.type || 'application/octet-stream',
            sizeBytes: file.size,
          }),
        });

        const putRes = await fetch(presigned.upload.url, {
          method: 'PUT',
          headers: {
            'Content-Type': file.type || 'application/octet-stream',
          },
          body: file,
        });

        if (!putRes.ok) {
          throw new Error(`Failed to upload ${file.name} to storage.`);
        }
      }

      // Langkah 3: Submit pengajuan agar status menjadi SUBMITTED
      setStatusStep('Finalizing submission & verifying SHA-256 checksum...');
      await apiFetch(`/submissions/${draft.id}/submit`, {
        method: 'POST',
      });

      router.push(`/dashboard/submissions/${draft.id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(`${err.message}${err.details ? ` (${JSON.stringify(err.details)})` : ''}`);
      } else if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('An unexpected error occurred during upload.');
      }
    } finally {
      setIsSubmitting(false);
      setStatusStep('');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-8 space-y-6 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Upload Artifact</h1>
        <p className="text-xs text-gray-500 mt-2">
          Submit the digital materials that support and enable verification of your thesis research.
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column (2/3) */}
        <div className="md:col-span-2 space-y-6">
          {/* Artifact Information */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Artifact Information</h2>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">Artifact title *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter the full title of your thesis artifact"
                  className="w-full px-4 py-2.5 text-xs text-gray-900 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-gray-300"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">Thesis Supervisor (Advisor) *</label>
                  <input
                    type="text"
                    value={advisor}
                    onChange={(e) => setAdvisor(e.target.value)}
                    placeholder="e.g. Dr. Sri Hartati"
                    className="w-full px-4 py-2.5 text-xs text-gray-900 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-gray-300"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">Graduation Year *</label>
                  <input
                    type="number"
                    min={2000}
                    max={2100}
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                    className="w-full px-4 py-2.5 text-xs text-gray-900 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-gray-300"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">Abstract</label>
                <textarea
                  rows={3}
                  value={abstractText}
                  onChange={(e) => setAbstractText(e.target.value)}
                  placeholder="Brief summary of your thesis and artifact..."
                  className="w-full px-4 py-2.5 text-xs text-gray-900 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-gray-300"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">Keywords (comma-separated)</label>
                <input
                  type="text"
                  value={keywordsInput}
                  onChange={(e) => setKeywordsInput(e.target.value)}
                  placeholder="e.g. machine learning, computer vision, repository"
                  className="w-full px-4 py-2.5 text-xs text-gray-900 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-gray-300"
                />
              </div>
            </div>
          </div>

          {/* Artifact File */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Artifact Files (Max 10 files, 100 MB each)</h2>
            </div>
            <div className="p-6">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-gray-200 bg-gray-50 rounded-xl p-8 flex flex-col items-center justify-center text-center mb-4 cursor-pointer hover:bg-gray-100 transition"
              >
                <CloudUpload size={28} className="text-gray-400 mb-3" />
                <div className="text-sm font-semibold text-gray-900 mb-1">Click to select files</div>
                <div className="text-[11px] text-gray-400">
                  DOCUMENT (.pdf) • DATASET (.csv, .json, .xlsx, .zip) • SOURCE_CODE (.zip, .tar.gz) • Max 100 MB/file
                </div>
              </div>

              {/* Daftar File Terpilih */}
              {selectedFiles.length > 0 && (
                <div className="space-y-2 mb-4">
                  {selectedFiles.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3 bg-gray-50 border border-gray-200 rounded-lg text-xs"
                    >
                      <div className="flex items-center space-x-2.5 truncate pr-2">
                        <FileText size={16} className="text-gray-500 shrink-0" />
                        <div className="truncate">
                          <div className="font-medium text-gray-900 truncate">{item.file.name}</div>
                          <div className="text-[10px] text-gray-400">{formatBytes(item.file.size)}</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2 shrink-0">
                        <select
                          value={item.kind}
                          onChange={(e) => updateFileKind(idx, e.target.value as FileKind)}
                          className="px-2 py-1 text-[11px] border border-gray-300 rounded bg-white text-gray-700"
                        >
                          <option value="DOCUMENT">DOCUMENT</option>
                          <option value="DATASET">DATASET</option>
                          <option value="SOURCE_CODE">SOURCE_CODE</option>
                          <option value="OTHER">OTHER</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => removeFile(idx)}
                          className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="bg-slate-50 border border-slate-100 rounded-lg p-4 flex items-start space-x-3">
                <ShieldCheck size={16} className="text-slate-500 shrink-0 mt-0.5" />
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  File integrity is verified automatically after upload. A SHA-256 checksum will be generated and stored with your submission—no manual hash entry is required.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (1/3) */}
        <div className="space-y-6">
          {/* Access Policy */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Access Policy</h2>
            </div>
            <div className="p-6 space-y-5">
              {(
                [
                  {
                    value: 'PUBLIC',
                    title: 'Public (Open access)',
                    desc: 'Anyone may view and download the verified artifact.',
                  },
                  {
                    value: 'INTERNAL',
                    title: 'Internal (UGM Login)',
                    desc: 'Visible publicly, but download requires logged-in institutional account.',
                  },
                  {
                    value: 'PRIVATE',
                    title: 'Private (Restricted)',
                    desc: 'Hidden from public repository; accessible only by owner and admin.',
                  },
                ] as const
              ).map((opt) => (
                <label
                  key={opt.value}
                  onClick={() => setAccessPolicy(opt.value)}
                  className="flex items-start space-x-3 cursor-pointer"
                >
                  <div
                    className={`h-4 w-4 rounded-full shrink-0 mt-0.5 ${
                      accessPolicy === opt.value
                        ? 'border-blue-600 border-[5px]'
                        : 'border border-gray-300'
                    }`}
                  />
                  <div>
                    <div className="text-xs font-semibold text-gray-900">{opt.title}</div>
                    <div className="text-[11px] text-gray-500 mt-1">{opt.desc}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Ready to submit? */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Ready to submit?</h2>
            </div>
            <div className="p-6">
              <p className="text-[11px] text-gray-500 mb-5 leading-relaxed">
                {statusStep || 'Review the artifact title, files, and access policy before submission.'}
              </p>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center space-x-2 bg-[#1E293B] text-white px-4 py-2.5 rounded-md text-xs font-medium hover:bg-[#0F172A] disabled:opacity-50 transition"
              >
                <ArrowRight size={14} />
                <span>{isSubmitting ? 'Uploading...' : 'Submit Artifact'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}