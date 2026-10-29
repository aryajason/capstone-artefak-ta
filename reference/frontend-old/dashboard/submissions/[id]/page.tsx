import { Download, CheckCircle2 } from 'lucide-react';

export default function SubmissionDetail({ params }: { params: { id: string } }) {
  // In a real app, fetch data based on params.id
  
  return (
    <div className="p-8 space-y-6 max-w-7xl">
      {/* Header & Action Button */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tangible Interfaces for Collaborative Climate Data Exploration</h1>
          <p className="text-xs text-gray-500 mt-2">
            Submission ID ART-2026-0841 • Submitted 18 September 2026
          </p>
        </div>
        <button className="flex items-center space-x-2 bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-md text-xs font-medium hover:bg-gray-50 transition">
          <Download size={14} />
          <span>Download File</span>
        </button>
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
              <div className="grid grid-cols-3 gap-y-4 text-xs">
                <div className="text-gray-500">Artifact title</div>
                <div className="col-span-2 font-medium text-gray-900">Tangible Interfaces for Collaborative Climate Data Exploration</div>
                
                <div className="text-gray-500 mt-2">Author</div>
                <div className="col-span-2 font-medium text-gray-900 mt-2">Maya Chen</div>
                
                <div className="text-gray-500 mt-2">Programme</div>
                <div className="col-span-2 font-medium text-gray-900 mt-2">MSc Human-Computer Interaction</div>
                
                <div className="text-gray-500 mt-2">Thesis supervisor</div>
                <div className="col-span-2 font-medium text-gray-900 mt-2">Dr. Elena Marquez</div>
              </div>
            </div>
          </div>

          {/* File Information */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">File Information</h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-3 gap-y-4 text-xs">
                <div className="text-gray-500">File name</div>
                <div className="col-span-2 font-medium text-gray-900">chen_climate_interfaces_artifact.zip</div>
                
                <div className="text-gray-500 mt-2">File type</div>
                <div className="col-span-2 font-medium text-gray-900 mt-2">ZIP archive</div>
                
                <div className="text-gray-500 mt-2">File size</div>
                <div className="col-span-2 font-medium text-gray-900 mt-2">284.6 MB</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (1/3) */}
        <div className="space-y-6">
          {/* Submission Status */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Submission Status</h2>
            </div>
            <div className="p-6">
              <span className="inline-block px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-full text-xs font-medium mb-4">
                In Review
              </span>
              <p className="text-xs text-gray-600 leading-relaxed max-w-[200px]">
                Your artifact is being reviewed by the graduate research office.
              </p>
            </div>
          </div>

          {/* File Integrity */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">File Integrity</h2>
            </div>
            <div className="p-6 flex items-start space-x-3">
              <CheckCircle2 size={18} className="text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-xs font-semibold text-emerald-700">Integrity verified</h3>
                <p className="text-[11px] text-gray-400 mt-1">SHA-256 • 7B2E...91AF</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
