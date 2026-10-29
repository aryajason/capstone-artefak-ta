import { Upload, Search, ChevronDown } from 'lucide-react';
import Link from 'next/link';

export default function SubmissionsPage() {
  const submissions = [
    {
      id: 1,
      title: 'Tangible Interfaces for Collaborative Climate Data Exploration',
      type: 'Dataset + prototype',
      date: '18 Sep 2026',
      status: 'In Review',
      statusStyle: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    {
      id: 2,
      title: 'Evaluating Trust in Clinical Decision Support Systems',
      type: 'Interview dataset',
      date: '04 Sep 2026',
      status: 'Approved',
      statusStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      id: 3,
      title: 'Accessible Wayfinding in Complex Campus Environments',
      type: 'Design archive',
      date: '21 Aug 2026',
      status: 'Rejected',
      statusStyle: 'bg-rose-50 text-rose-700 border-rose-200',
    },
    {
      id: 4,
      title: 'Participatory Methods for Civic Technology Co-design',
      type: 'Research toolkit',
      date: '12 Jul 2026',
      status: 'Approved',
      statusStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
  ];

  return (
    <div className="p-8 space-y-6 max-w-6xl">
      {/* Header & Action Button */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Submissions</h1>
          <p className="text-xs text-gray-500 mt-1">
            Review the status and records of artifacts submitted with your thesis.
          </p>
        </div>
        <Link href="/dashboard/upload" className="flex items-center space-x-2 bg-[#1E293B] text-white px-4 py-2 rounded-md text-xs font-medium hover:bg-[#0F172A] transition">
          <Upload size={14} />
          <span>Upload Artifact</span>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex space-x-4">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input 
            type="text" 
            placeholder="Search your submissions" 
            className="w-full pl-9 pr-4 py-2 text-xs border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-gray-300"
          />
        </div>
        <button className="flex items-center space-x-2 px-4 py-2 text-xs border border-gray-200 rounded-md bg-white hover:bg-gray-50 text-gray-600">
          <span>All statuses</span>
          <ChevronDown size={14} />
        </button>
      </div>

      {/* Table/List */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-900">{submissions.length} submissions</h2>
        </div>
        <div className="divide-y divide-gray-100">
          {submissions.map((sub) => (
            <Link key={sub.id} href={`/dashboard/submissions/${sub.id}`} className="px-6 py-4 flex justify-between items-center hover:bg-gray-50 block transition">
              <div>
                <h3 className="text-sm font-semibold text-gray-800">{sub.title}</h3>
                <p className="text-[11px] text-gray-400 mt-1">{sub.type}</p>
              </div>
              <div className="flex items-center space-x-6">
                <span className="text-xs text-gray-400">{sub.date}</span>
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-medium border ${sub.statusStyle} w-24 text-center`}>
                  {sub.status}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
