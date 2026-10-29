export default function AdminSubmissionDetail() {
  return (
    <div className="p-8 space-y-6 max-w-7xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Submission Detail</h1>
        <p className="text-xs text-gray-500 mt-2">
          ART-2026-0841 • Submitted 18 September 2026
        </p>
      </div>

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
                <div className="col-span-2 font-medium text-gray-900">Maya Chen</div>
                
                <div className="text-gray-500 border-t border-gray-50 pt-4">Student ID</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-50 pt-4">26/512841/PA/22418</div>
                
                <div className="text-gray-500 border-t border-gray-50 pt-4">Programme</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-50 pt-4">MSc Human-Computer Interaction</div>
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
                <div className="col-span-2 font-medium text-gray-900">Tangible Interfaces for Collaborative Climate Data Exploration</div>
                
                <div className="text-gray-500 border-t border-gray-50 pt-4">Supervisor</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-50 pt-4">Dr. Elena Marquez</div>
                
                <div className="text-gray-500 border-t border-gray-50 pt-4">Access Policy</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-50 pt-4">Department access</div>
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
                
                <div className="text-gray-500 border-t border-gray-50 pt-4">File type and size</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-50 pt-4">ZIP archive • 284.6 MB</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (1/3) */}
        <div className="space-y-6">
          {/* Current Submission Status */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Current Submission Status</h2>
            </div>
            <div className="p-6">
              <span className="inline-block px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-full text-xs font-medium mb-4">
                In Review
              </span>
              <p className="text-[11px] text-gray-500 leading-relaxed">
                Status changes are automatically recorded in the Audit Log.
              </p>
            </div>
          </div>

          {/* File Integrity / Hash Verification */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">File Integrity / Hash Verification</h2>
            </div>
            <div className="p-6">
              <h3 className="text-xs font-semibold text-emerald-700">File Integrity Verified</h3>
              <p className="text-[11px] text-gray-400 mt-1 mb-4">SHA-256 • 7B2E...91AF</p>
              
              <p className="text-[11px] text-gray-500 leading-relaxed">
                Integrity is automatically determined from the stored checksum. Admins do not manually enter a hash.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            <button className="w-full bg-[#273E54] text-white px-4 py-3 rounded-md text-xs font-medium hover:bg-[#1A2D40] transition text-left pl-5">
              Approve
            </button>
            <button className="w-full bg-[#8B2C30] text-white px-4 py-3 rounded-md text-xs font-medium hover:bg-[#6D1F23] transition text-left pl-5">
              Reject
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
