import { CloudUpload, ShieldCheck, ArrowRight } from 'lucide-react';

export default function UploadArtifact() {
  return (
    <div className="p-8 space-y-6 max-w-7xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Upload Artifact</h1>
        <p className="text-xs text-gray-500 mt-2">
          Submit the digital materials that support and enable verification of your thesis research.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column (2/3) */}
        <div className="md:col-span-2 space-y-6">
          {/* Artifact Information */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Artifact Information</h2>
            </div>
            <div className="p-6">
              <label className="block text-xs font-semibold text-gray-700 mb-2">Artifact title</label>
              <input 
                type="text" 
                placeholder="Enter the full title of your thesis artifact" 
                className="w-full px-4 py-2.5 text-xs border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-gray-300"
              />
            </div>
          </div>

          {/* Artifact File */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Artifact File</h2>
            </div>
            <div className="p-6">
              <div className="border-2 border-dashed border-gray-200 bg-gray-50 rounded-xl p-10 flex flex-col items-center justify-center text-center mb-4 cursor-pointer hover:bg-gray-100 transition">
                <CloudUpload size={28} className="text-gray-400 mb-4" />
                <div className="text-sm font-semibold text-gray-900 mb-1">Drop your artifact file here, or browse</div>
                <div className="text-[11px] text-gray-400">ZIP, PDF, CSV, or TAR.GZ • Maximum 2 GB</div>
              </div>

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
              <label className="flex items-start space-x-3 cursor-pointer">
                <div className="flex items-center justify-center h-4 w-4 rounded-full border border-blue-600 border-[5px] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-gray-900">Open access</div>
                  <div className="text-[11px] text-gray-500 mt-1">Anyone may view and download the artifact.</div>
                </div>
              </label>
              
              <label className="flex items-start space-x-3 cursor-pointer">
                <div className="h-4 w-4 rounded-full border border-gray-300 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-gray-900">Department access</div>
                  <div className="text-[11px] text-gray-500 mt-1">Available to authenticated department members.</div>
                </div>
              </label>

              <label className="flex items-start space-x-3 cursor-pointer">
                <div className="h-4 w-4 rounded-full border border-gray-300 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-gray-900">Restricted</div>
                  <div className="text-[11px] text-gray-500 mt-1">Access requires approval from the author.</div>
                </div>
              </label>
            </div>
          </div>

          {/* Ready to submit? */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Ready to submit?</h2>
            </div>
            <div className="p-6">
              <p className="text-[11px] text-gray-500 mb-5 leading-relaxed">
                Review the artifact title, file, and access policy before submission.
              </p>
              <button className="w-full flex items-center justify-center space-x-2 bg-[#1E293B] text-white px-4 py-2.5 rounded-md text-xs font-medium hover:bg-[#0F172A] transition">
                <ArrowRight size={14} />
                <span>Review and Submit</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
