"use client";

import { useState } from 'react';
import { XCircle, CheckCircle2 } from 'lucide-react';

export default function VerifyArtifactPage() {
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<'idle' | 'valid' | 'invalid'>('idle');

  const handleVerify = () => {
    if (!code) return;
    
    // Valid code based on the design
    if (code === 'UGM-ART-2026-0841') {
      setStatus('valid');
    } else {
      setStatus('invalid');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-gray-800 font-sans flex flex-col">
      {/* Minimal Header */}
      <header className="flex justify-between items-center px-8 py-4 bg-white border-b border-gray-100">
        <div className="flex items-center space-x-3">
          <div className="bg-[#0D1117] text-white font-bold px-2 py-1 rounded text-xs">
            UGM
          </div>
          <div>
            <h2 className="font-semibold text-xs leading-tight">Universitas Gadjah Mada</h2>
            <p className="text-[10px] text-gray-400">Thesis Artifact Repository</p>
          </div>
        </div>
        <div className="text-xs text-gray-400">
          Department of Computer Science and Electronics
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center pt-16 px-4">
        <div className="w-full max-w-3xl flex flex-col items-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Verify Artifact</h1>
          <p className="text-xs text-gray-500 mb-8">
            Enter an artifact verification code to confirm its repository record and file integrity.
          </p>

          {/* Verification Form */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 w-full mb-6">
            <input
              type="text"
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setStatus('idle');
              }}
              placeholder="UGM-ART-0000-XXXX"
              className={`w-full px-4 py-3 text-sm border rounded-lg focus:outline-none focus:ring-1 transition mb-4 ${
                status === 'invalid' 
                  ? 'border-red-300 focus:ring-red-300' 
                  : 'border-gray-200 focus:ring-gray-300'
              }`}
            />
            <button
              onClick={handleVerify}
              className="bg-[#273E54] text-white px-6 py-2.5 rounded-md text-sm font-medium hover:bg-[#1A2D40] transition"
            >
              Verify
            </button>
          </div>

          {/* Invalid State */}
          {status === 'invalid' && (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-10 w-full flex flex-col items-center text-center">
              <XCircle size={24} className="text-red-500 mb-4 stroke-[1.5]" />
              <h3 className="text-base font-semibold text-gray-900 mb-1">Invalid verification code</h3>
              <p className="text-xs text-gray-500">
                No artifact record matches this code. Check the code and try again.
              </p>
            </div>
          )}

          {/* Valid State */}
          {status === 'valid' && (
            <div className="w-full space-y-6">
              {/* Success Banner */}
              <div className="bg-emerald-50 rounded-xl border border-emerald-100 p-6 flex flex-col items-start">
                <CheckCircle2 size={24} className="text-emerald-500 mb-3 stroke-[1.5]" />
                <h3 className="text-sm font-semibold text-emerald-800 mb-1">Artifact is valid</h3>
                <p className="text-[11px] text-emerald-600">
                  This record and its stored file checksum have been successfully verified.
                </p>
              </div>

              {/* Detail Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Left Column */}
                <div className="space-y-6">
                  {/* Artifact Information */}
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100">
                      <h2 className="text-sm font-semibold text-gray-900">Artifact Information</h2>
                    </div>
                    <div className="p-6">
                      <div className="space-y-4 text-xs">
                        <div>
                          <div className="text-gray-400 mb-1">Artifact title</div>
                          <div className="font-medium text-gray-900 leading-relaxed">Tangible Interfaces for Collaborative Climate Data Exploration</div>
                        </div>
                        <div className="border-t border-gray-50 pt-4">
                          <div className="text-gray-400 mb-1">Author</div>
                          <div className="font-medium text-gray-900">Maya Chen</div>
                        </div>
                        <div className="border-t border-gray-50 pt-4">
                          <div className="text-gray-400 mb-1">Artifact ID</div>
                          <div className="font-medium text-gray-900">ART-2026-0841</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* File Information */}
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100">
                      <h2 className="text-sm font-semibold text-gray-900">File Information</h2>
                    </div>
                    <div className="p-6">
                      <div className="space-y-4 text-xs">
                        <div>
                          <div className="text-gray-400 mb-1">File name</div>
                          <div className="font-medium text-gray-900">chen_climate_interfaces_artifact.zip</div>
                        </div>
                        <div className="border-t border-gray-50 pt-4">
                          <div className="text-gray-400 mb-1">File size</div>
                          <div className="font-medium text-gray-900">284.6 MB</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column */}
                <div className="space-y-6">
                  {/* Submission Status */}
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100">
                      <h2 className="text-sm font-semibold text-gray-900">Submission Status</h2>
                    </div>
                    <div className="p-6">
                      <span className="inline-block px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[11px] font-medium">
                        Approved
                      </span>
                    </div>
                  </div>

                  {/* File Integrity */}
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100">
                      <h2 className="text-sm font-semibold text-gray-900">File Integrity</h2>
                    </div>
                    <div className="p-6">
                      <h3 className="text-xs font-semibold text-emerald-700">File Integrity Verified</h3>
                      <p className="text-[11px] text-gray-400 mt-1">SHA-256 • 7B2E...91AF</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
