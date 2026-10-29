import { Download, CheckCircle2 } from 'lucide-react';

export default function ArtifactDetail({ params }: { params: { id: string } }) {
  // In a real app, fetch data based on params.id
  
  return (
    <div className="p-8 space-y-6 max-w-6xl">
      {/* Header & Action Button */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Open-source Toolkit for Participatory Urban Heat Mapping</h1>
          <p className="text-xs text-gray-500 mt-2">
            Research artifact deposited by Aisha Rahman • MSc Urban Informatics • 2026
          </p>
        </div>
        <button className="flex items-center space-x-2 bg-[#1E293B] text-white px-4 py-2.5 rounded-md text-xs font-medium hover:bg-[#0F172A] transition">
          <Download size={14} />
          <span>Download Artifact</span>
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
              <div className="grid grid-cols-3 gap-y-5 text-xs">
                <div className="text-gray-500">Author</div>
                <div className="col-span-2 font-medium text-gray-900">Aisha Rahman</div>
                
                <div className="text-gray-500 border-t border-gray-50 pt-5">Programme</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-50 pt-5">MSc Urban Informatics</div>
                
                <div className="text-gray-500 border-t border-gray-50 pt-5">Supervisor</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-50 pt-5">Professor David Okafor</div>
                
                <div className="text-gray-500 border-t border-gray-50 pt-5">Keywords</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-50 pt-5">urban heat, participatory mapping, civic data</div>
                
                <div className="text-gray-500 border-t border-gray-50 pt-5">Description</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-50 pt-5 leading-relaxed">
                  An open toolkit for community-led collection, analysis, and communication of neighborhood heat exposure data.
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
              <div className="grid grid-cols-3 gap-y-5 text-xs">
                <div className="text-gray-500">File name</div>
                <div className="col-span-2 font-medium text-gray-900">rahman_urban_heat_toolkit_v1.2.zip</div>
                
                <div className="text-gray-500 border-t border-gray-50 pt-5">Version</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-50 pt-5">1.2</div>
                
                <div className="text-gray-500 border-t border-gray-50 pt-5">File size</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-50 pt-5">418.2 MB</div>
                
                <div className="text-gray-500 border-t border-gray-50 pt-5">Deposited</div>
                <div className="col-span-2 font-medium text-gray-900 border-t border-gray-50 pt-5">12 June 2026</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (1/3) */}
        <div className="space-y-6">
          {/* File Integrity */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">File Integrity</h2>
            </div>
            <div className="p-6 flex items-start space-x-3">
              <CheckCircle2 size={18} className="text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-xs font-semibold text-emerald-700">Integrity verified</h3>
                <p className="text-[11px] text-gray-400 mt-1">SHA-256 checksum matched<br/>3D8A...B042</p>
              </div>
            </div>
          </div>
          
          {/* Access Policy */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Access Policy</h2>
            </div>
            <div className="p-6">
              <h3 className="text-xs font-semibold text-gray-900">Open access</h3>
              <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">
                This artifact may be viewed, downloaded, and reused with attribution.
              </p>
            </div>
          </div>

          <button className="w-full flex items-center justify-center space-x-2 bg-[#1E293B] text-white px-4 py-2.5 rounded-md text-xs font-medium hover:bg-[#0F172A] transition">
            <Download size={14} />
            <span>Download Artifact</span>
          </button>
        </div>
      </div>
    </div>
  );
}
