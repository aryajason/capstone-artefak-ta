'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  CloudUpload,
  ShieldCheck,
  ArrowRight,
  Trash2,
  FileText,
  Database,
  Code2,
  X,
  ChevronDown,
  Check,
} from 'lucide-react';
import { apiFetch, ApiError } from '../../../lib/api';
import { AccessPolicy, FileKind, formatBytes } from '../../../lib/submissions';

const MAX_PDF_BYTES = 30 * 1024 * 1024; // 30 MB
const MAX_OTHER_BYTES = 100 * 1024 * 1024; // 100 MB

const ADVISORS = ['Dr. Elena Marquez', 'Prof. Budi Santoso'];

export default function UploadArtifact() {
  const router = useRouter();
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const datasetInputRef = useRef<HTMLInputElement>(null);
  const sourceCodeInputRef = useRef<HTMLInputElement>(null);
  const advisorDropdownRef = useRef<HTMLDivElement>(null);

  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: currentYear - 1999 }, (_, i) => currentYear - i);

  // Metadata
  const [title, setTitle] = useState('');
  const [abstractText, setAbstractText] = useState('');
  const [keywords, setKeywords] = useState<string[]>([]);
  const [keywordDraft, setKeywordDraft] = useState('');
  const [year, setYear] = useState(currentYear);
  const [advisor, setAdvisor] = useState('');
  const [advisorDropdownOpen, setAdvisorDropdownOpen] = useState(false);
  const [accessPolicy, setAccessPolicy] = useState<AccessPolicy>('INTERNAL');

  // File terpisah sesuai desain & aturan backend terbaru
  const [thesisPdf, setThesisPdf] = useState<File | null>(null);
  const [datasetFile, setDatasetFile] = useState<File | null>(null);
  const [sourceCodeFile, setSourceCodeFile] = useState<File | null>(null);
  const [isDraggingPdf, setIsDraggingPdf] = useState(false);

  const [statusStep, setStatusStep] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (advisorDropdownRef.current && !advisorDropdownRef.current.contains(e.target as Node)) {
        setAdvisorDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // === HANDLER KATA KUNCI (CHIPS, MAKS 5) ===
  const addKeyword = (raw: string) => {
    const cleaned = raw.trim().replace(/,+$/, '').trim();
    if (!cleaned) return;
    if (keywords.length >= 5) {
      setErrorMsg('Maksimal 5 kata kunci.');
      return;
    }
    if (keywords.some((k) => k.toLowerCase() === cleaned.toLowerCase())) {
      setKeywordDraft('');
      return;
    }
    setKeywords((prev) => [...prev, cleaned]);
    setKeywordDraft('');
    setErrorMsg('');
  };

  const handleKeywordKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addKeyword(keywordDraft);
    } else if (e.key === 'Backspace' && !keywordDraft && keywords.length > 0) {
      setKeywords((prev) => prev.slice(0, -1));
    }
  };

  const removeKeyword = (idx: number) => {
    setKeywords((prev) => prev.filter((_, i) => i !== idx));
  };

  // === HANDLER FILE THESIS PDF (WAJIB, MAX 30 MB) ===
  const validateAndSetPdf = (file: File | undefined) => {
    if (!file) return;
    setErrorMsg('');

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setErrorMsg('File thesis utama harus berformat .pdf.');
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setErrorMsg('Ukuran PDF thesis maksimal 30 MB.');
      return;
    }
    setThesisPdf(file);
  };

  const handlePdfDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingPdf(false);
    const droppedFile = e.dataTransfer.files?.[0];
    validateAndSetPdf(droppedFile);
  };

  // === HANDLER LAMPIRAN OPSIONAL (MAX 100 MB) ===
  const validateAndSetDataset = (file: File | undefined) => {
    if (!file) return;
    setErrorMsg('');
    const lower = file.name.toLowerCase();
    const allowed = ['.zip', '.csv', '.json', '.xlsx', '.tar.gz', '.tgz'];
    if (!allowed.some((ext) => lower.endsWith(ext))) {
      setErrorMsg('Format dataset harus ZIP, CSV, JSON, XLSX, atau TAR.GZ.');
      return;
    }
    if (file.size > MAX_OTHER_BYTES) {
      setErrorMsg('Ukuran dataset maksimal 100 MB.');
      return;
    }
    setDatasetFile(file);
  };

  const validateAndSetSourceCode = (file: File | undefined) => {
    if (!file) return;
    setErrorMsg('');
    const lower = file.name.toLowerCase();
    const allowed = ['.zip', '.tar.gz', '.tgz'];
    if (!allowed.some((ext) => lower.endsWith(ext))) {
      setErrorMsg('Format source code harus ZIP atau TAR.GZ.');
      return;
    }
    if (file.size > MAX_OTHER_BYTES) {
      setErrorMsg('Ukuran source code maksimal 100 MB.');
      return;
    }
    setSourceCodeFile(file);
  };

  // === HANDLER SUBMIT ===
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!advisor) {
      setErrorMsg('Pilih pembimbing thesis dari daftar.');
      return;
    }

    if (!thesisPdf) {
      setErrorMsg('File Thesis PDF wajib diunggah (maksimal 30 MB).');
      return;
    }

    const filesToUpload: { file: File; kind: FileKind }[] = [{ file: thesisPdf, kind: 'DOCUMENT' }];
    if (datasetFile) filesToUpload.push({ file: datasetFile, kind: 'DATASET' });
    if (sourceCodeFile) filesToUpload.push({ file: sourceCodeFile, kind: 'SOURCE_CODE' });

    const finalKeywords = keywordDraft.trim()
      ? [...keywords, keywordDraft.trim()].slice(0, 5)
      : keywords;

    setIsSubmitting(true);

    try {
      // Langkah 1: Buat Draft Submission
      setStatusStep('Membuat draft pengajuan...');
      const draft = await apiFetch<{ id: string }>('/submissions', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          year: Number(year),
          advisor,
          abstract: abstractText.trim() || undefined,
          keywords: finalKeywords,
          accessPolicy,
        }),
      });

      // Langkah 2: Minta Presigned URL & Upload Langsung ke MinIO untuk tiap file
      for (let i = 0; i < filesToUpload.length; i++) {
        const { file, kind } = filesToUpload[i];
        setStatusStep(`Mengunggah file ${i + 1}/${filesToUpload.length}: ${file.name}...`);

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
          throw new Error(`Gagal mengunggah ${file.name} ke penyimpanan.`);
        }
      }

      // Langkah 3: Submit pengajuan agar status menjadi SUBMITTED & hitung SHA-256
      setStatusStep('Mengirim pengajuan & memverifikasi checksum SHA-256...');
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
        setErrorMsg('Terjadi kesalahan saat mengunggah artefak.');
      }
    } finally {
      setIsSubmitting(false);
      setStatusStep('');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-5 md:p-8 space-y-5 md:space-y-6 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Upload Artefak</h1>
        <p className="text-xs text-gray-500 mt-1.5">
          Kirim materi digital yang mendukung dan memungkinkan verifikasi penelitian thesis Anda.
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 md:gap-6">
        {/* Kolom Kiri (2/3) */}
        <div className="lg:col-span-2 space-y-5 md:space-y-6">
          {/* Card: Informasi Artefak */}
          <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm relative z-20">
            <div className="px-5 md:px-6 py-3.5 md:py-4 border-b border-gray-100 rounded-t-xl">
              <h2 className="text-sm font-semibold text-gray-900">Informasi Artefak</h2>
            </div>
            <div className="p-5 md:p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Judul artefak *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Masukkan judul lengkap thesis Anda"
                  className="w-full px-3.5 py-2.5 text-xs text-gray-900 placeholder-gray-400 border border-gray-200 rounded-lg focus:outline-none focus:border-[#063A7B] focus:ring-1 focus:ring-[#063A7B]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Abstrak
                </label>
                <textarea
                  rows={4}
                  value={abstractText}
                  onChange={(e) => setAbstractText(e.target.value)}
                  placeholder="Tempel abstrak thesis Anda (150–300 kata)"
                  className="w-full px-3.5 py-2.5 text-xs text-gray-900 placeholder-gray-400 border border-gray-200 rounded-lg focus:outline-none focus:border-[#063A7B] focus:ring-1 focus:ring-[#063A7B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Kata kunci
                </label>
                <div className="flex flex-wrap items-center gap-1.5 w-full px-3 py-2 border border-gray-200 rounded-lg focus-within:border-[#063A7B] focus-within:ring-1 focus-within:ring-[#063A7B] bg-white">
                  {keywords.map((kw, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E8F0FA] text-[#063A7B] text-[11px] font-medium"
                    >
                      <span>{kw}</span>
                      <button
                        type="button"
                        onClick={() => removeKeyword(idx)}
                        className="hover:text-[#04244d] cursor-pointer"
                        aria-label={`Hapus kata kunci ${kw}`}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                  <input
                    type="text"
                    value={keywordDraft}
                    onChange={(e) => setKeywordDraft(e.target.value)}
                    onKeyDown={handleKeywordKeyDown}
                    placeholder={keywords.length < 5 ? 'Tambah kata kunci...' : 'Maksimal 5 kata kunci'}
                    disabled={keywords.length >= 5}
                    className="flex-1 min-w-[120px] text-xs text-gray-900 placeholder-gray-400 focus:outline-none py-0.5 disabled:bg-transparent"
                  />
                </div>
                <p className="text-[11px] text-gray-400 mt-1.5">
                  Tekan Enter setelah tiap kata kunci. Maksimal 5 kata kunci.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 md:gap-4 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Tahun *
                  </label>
                  <select
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                    className="w-full px-3 md:px-3.5 py-2.5 text-xs text-gray-900 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#063A7B] focus:ring-1 focus:ring-[#063A7B]"
                    required
                  >
                    {yearOptions.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-span-2 relative" ref={advisorDropdownRef}>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Pembimbing thesis *
                  </label>
                  <button
                    type="button"
                    onClick={() => setAdvisorDropdownOpen((prev) => !prev)}
                    className="w-full flex items-center justify-between px-3 md:px-3.5 py-2.5 text-xs bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#063A7B] focus:ring-1 focus:ring-[#063A7B] cursor-pointer text-left"
                  >
                    <span className={`truncate pr-2 ${advisor ? 'text-gray-900' : 'text-gray-400'}`}>
                      {advisor || 'Pilih pembimbing thesis'}
                    </span>
                    <ChevronDown
                      size={14}
                      className={`text-gray-400 shrink-0 transition-transform ${
                        advisorDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {advisorDropdownOpen && (
                    <div className="absolute z-50 mt-1.5 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-[190px] overflow-y-auto py-1">
                      {ADVISORS.map((name) => {
                        const isSelected = advisor === name;
                        return (
                          <button
                            key={name}
                            type="button"
                            onClick={() => {
                              setAdvisor(name);
                              setAdvisorDropdownOpen(false);
                            }}
                            className={`w-full flex items-center justify-between px-3.5 py-2 text-xs text-left hover:bg-[#F3F6FA] transition cursor-pointer ${
                              isSelected
                                ? 'bg-[#E8F0FA]/60 text-[#063A7B] font-semibold'
                                : 'text-gray-700'
                            }`}
                          >
                            <span className="truncate pr-2">{name}</span>
                            {isSelected && <Check size={13} className="text-[#063A7B] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Card: File */}
          <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm overflow-hidden">
            <div className="px-5 md:px-6 py-3.5 md:py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">File</h2>
            </div>
            <div className="p-5 md:p-6 space-y-5">
              {/* Bagian 1: Thesis PDF */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2">
                  Thesis PDF
                </label>
                <input
                  ref={pdfInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(e) => {
                    validateAndSetPdf(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                  className="hidden"
                />

                {!thesisPdf ? (
                  <div
                    onClick={() => pdfInputRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDraggingPdf(true);
                    }}
                    onDragLeave={() => setIsDraggingPdf(false)}
                    onDrop={handlePdfDrop}
                    className={`border border-dashed rounded-xl p-6 md:p-8 flex flex-col items-center justify-center text-center cursor-pointer transition ${
                      isDraggingPdf
                        ? 'border-[#063A7B] bg-blue-50/50'
                        : 'border-gray-300 bg-gray-50/70 hover:bg-gray-100/70'
                    }`}
                  >
                    <CloudUpload size={26} className="text-gray-400 mb-2.5" />
                    <div className="text-xs font-semibold text-[#063A7B] md:text-gray-800 mb-1">
                      <span className="md:hidden">Ketuk untuk memilih PDF thesis Anda</span>
                      <span className="hidden md:inline">Tarik PDF thesis Anda ke sini, atau pilih file</span>
                    </div>
                    <div className="text-[11px] text-gray-400">
                      Wajib · Hanya PDF · Maksimal 30 MB
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between p-3.5 bg-blue-50/40 border border-blue-200 rounded-xl text-xs">
                    <div className="flex items-center space-x-3 truncate pr-2">
                      <div className="w-8 h-8 rounded-lg bg-[#E8F0FA] text-[#063A7B] flex items-center justify-center shrink-0">
                        <FileText size={16} />
                      </div>
                      <div className="truncate">
                        <div className="font-semibold text-gray-900 truncate">{thesisPdf.name}</div>
                        <div className="text-[11px] text-gray-500">
                          {formatBytes(thesisPdf.size)} · PDF Thesis
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => pdfInputRef.current?.click()}
                        className="px-2.5 py-1 text-[11px] font-medium text-[#063A7B] bg-white border border-gray-200 rounded-md hover:bg-gray-50 cursor-pointer"
                      >
                        Ganti
                      </button>
                      <button
                        type="button"
                        onClick={() => setThesisPdf(null)}
                        className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-md cursor-pointer"
                        aria-label="Hapus file PDF"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Bagian 2: Lampiran opsional */}
              <div>
                <div className="flex items-center space-x-2 mb-2.5">
                  <span className="text-xs font-semibold text-gray-700">Lampiran opsional</span>
                  <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 text-[10px] font-medium">
                    Opsional
                  </span>
                </div>

                <div className="space-y-2.5">
                  {/* Dataset */}
                  <input
                    ref={datasetInputRef}
                    type="file"
                    accept=".zip,.csv,.json,.xlsx,.tar.gz,.tgz"
                    onChange={(e) => {
                      validateAndSetDataset(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                  <div className="flex items-center justify-between p-3.5 border border-gray-200 rounded-xl bg-white">
                    <div className="flex items-center space-x-3 truncate pr-3">
                      <div className="w-8 h-8 rounded-lg bg-gray-50 border border-gray-200 text-gray-500 flex items-center justify-center shrink-0">
                        <Database size={15} />
                      </div>
                      <div className="truncate">
                        <div className="text-xs font-semibold text-gray-800">Dataset</div>
                        <div className="text-[11px] text-gray-400 truncate">
                          {datasetFile
                            ? `${datasetFile.name} (${formatBytes(datasetFile.size)})`
                            : 'ZIP, CSV, atau TAR.GZ · Maksimal 100 MB'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => datasetInputRef.current?.click()}
                        className="text-xs font-semibold text-[#063A7B] md:font-medium md:text-gray-700 md:px-3 md:py-1.5 md:bg-white md:border md:border-gray-200 md:rounded-lg md:hover:bg-gray-50 cursor-pointer"
                      >
                        {datasetFile ? 'Ganti' : (
                          <>
                            <span className="md:hidden">Pilih</span>
                            <span className="hidden md:inline">Pilih file</span>
                          </>
                        )}
                      </button>
                      {datasetFile && (
                        <button
                          type="button"
                          onClick={() => setDatasetFile(null)}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-md cursor-pointer"
                          aria-label="Hapus dataset"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Source Code */}
                  <input
                    ref={sourceCodeInputRef}
                    type="file"
                    accept=".zip,.tar.gz,.tgz"
                    onChange={(e) => {
                      validateAndSetSourceCode(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                  <div className="flex items-center justify-between p-3.5 border border-gray-200 rounded-xl bg-white">
                    <div className="flex items-center space-x-3 truncate pr-3">
                      <div className="w-8 h-8 rounded-lg bg-gray-50 border border-gray-200 text-gray-500 flex items-center justify-center shrink-0">
                        <Code2 size={15} />
                      </div>
                      <div className="truncate">
                        <div className="text-xs font-semibold text-gray-800">Source code</div>
                        <div className="text-[11px] text-gray-400 truncate">
                          {sourceCodeFile
                            ? `${sourceCodeFile.name} (${formatBytes(sourceCodeFile.size)})`
                            : 'ZIP atau TAR.GZ · Maksimal 100 MB'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => sourceCodeInputRef.current?.click()}
                        className="text-xs font-semibold text-[#063A7B] md:font-medium md:text-gray-700 md:px-3 md:py-1.5 md:bg-white md:border md:border-gray-200 md:rounded-lg md:hover:bg-gray-50 cursor-pointer"
                      >
                        {sourceCodeFile ? 'Ganti' : (
                          <>
                            <span className="md:hidden">Pilih</span>
                            <span className="hidden md:inline">Pilih file</span>
                          </>
                        )}
                      </button>
                      {sourceCodeFile && (
                        <button
                          type="button"
                          onClick={() => setSourceCodeFile(null)}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-md cursor-pointer"
                          aria-label="Hapus source code"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-gray-400 mt-2.5">
                  Dataset dan source code hanya bisa di-download oleh Anda dan admin.
                </p>
              </div>

              {/* Info Integritas SHA-256 */}
              <div className="bg-slate-50 border border-slate-100 rounded-lg p-3.5 flex items-start space-x-2.5">
                <ShieldCheck size={16} className="text-slate-500 shrink-0 mt-0.5" />
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Integritas file dicek otomatis setelah upload. Checksum SHA-256 dibuat untuk setiap file dan disimpan bersama submission Anda.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Kolom Kanan (1/3) */}
        <div className="space-y-5 md:space-y-6">
          {/* Card: Akses */}
          <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm overflow-hidden">
            <div className="px-5 md:px-6 py-3.5 md:py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Akses</h2>
            </div>
            <div className="p-5 md:p-6 space-y-3 md:space-y-5">
              {(
                [
                  {
                    value: 'INTERNAL',
                    title: 'Semua pengguna login',
                    desc: 'Semua pengguna login bisa menemukan dan membaca PDF di repository.',
                  },
                  {
                    value: 'PRIVATE',
                    title: 'Privat',
                    desc: 'Hanya Anda dan admin yang bisa melihat artefak ini.',
                  },
                ] as const
              ).map((opt) => {
                const isSelected = accessPolicy === opt.value;
                return (
                  <label
                    key={opt.value}
                    onClick={() => setAccessPolicy(opt.value)}
                    className={`flex items-start space-x-3 cursor-pointer p-3.5 rounded-xl border transition md:p-0 md:rounded-none md:border-0 md:bg-transparent ${
                      isSelected
                        ? 'border-[#063A7B] bg-blue-50/20'
                        : 'border-gray-200 bg-white'
                    }`}
                  >
                    <div
                      className={`h-4 w-4 rounded-full shrink-0 mt-0.5 ${
                        isSelected ? 'border-[#063A7B] md:border-[#1D2B44] border-[5px]' : 'border border-gray-300'
                      }`}
                    />
                    <div>
                      <div className="text-xs font-semibold text-gray-900">{opt.title}</div>
                      <div className="text-[11px] text-gray-500 mt-1 leading-relaxed">{opt.desc}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Tombol Submit Standalone khusus HP (< md) */}
          <div className="md:hidden space-y-2">
            {statusStep && (
              <p className="text-[11px] text-gray-500 text-center">{statusStep}</p>
            )}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center space-x-2 bg-[#1D2B44] text-white px-4 py-3 rounded-xl text-xs font-semibold hover:bg-[#131D30] disabled:opacity-50 transition cursor-pointer"
            >
              <span>{isSubmitting ? 'Mengunggah...' : 'Review dan Kirim'}</span>
            </button>
          </div>

          {/* Card: Siap dikirim? (Hanya md ke atas - tidak berubah) */}
          <div className="hidden md:block bg-white rounded-xl border border-gray-200/80 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Siap dikirim?</h2>
            </div>
            <div className="p-6">
              <p className="text-[11px] text-gray-500 mb-5 leading-relaxed">
                {statusStep || 'Cek kembali judul artefak, file, dan akses sebelum mengirim.'}
              </p>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center space-x-2 bg-[#1D2B44] text-white px-4 py-2.5 rounded-lg text-xs font-medium hover:bg-[#131D30] disabled:opacity-50 transition cursor-pointer"
              >
                <ArrowRight size={14} />
                <span>{isSubmitting ? 'Mengunggah...' : 'Review dan Kirim'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}