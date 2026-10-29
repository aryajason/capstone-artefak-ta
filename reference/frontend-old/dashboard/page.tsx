import { Upload } from 'lucide-react';
import Link from 'next/link';

export default function StudentDashboard() {
  // Hardcoded data pengajuan mahasiswa
  const submissions = [
    {
      id: 1,
      title: 'Tangible Interfaces for Collaborative Climate Data Exploration',
      date: 'Submitted 18 September 2026',
      status: 'In Review',
      statusStyle: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    {
      id: 2,
      title: 'Evaluating Trust in Clinical Decision Support Systems',
      date: 'Submitted 04 September 2026',
      status: 'Approved',
      statusStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      id: 3,
      title: 'Accessible Wayfinding in Complex Campus Environments',
      date: 'Submitted 21 August 2026',
      status: 'Rejected',
      statusStyle: 'bg-rose-50 text-rose-700 border-rose-200',
    },
  ];

  return (
    <div className="p-8 space-y-6 max-w-7xl">
      {/* Welcome & Action Button */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Welcome back, Maya</h1>
          <p className="text-xs text-gray-500 mt-1">
            Track and share thesis artifacts within the Department of Computer Science and Electronics.
          </p>
        </div>
        <Link href="/dashboard/upload" className="flex items-center space-x-2 bg-[#1E293B] text-white px-4 py-2 rounded-md text-xs font-medium hover:bg-[#0F172A] transition">
          <Upload size={14} />
          <span>Upload Artifact</span>
        </Link>
      </div>

      {/* Cards Statistik */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="text-xs text-gray-500">Total Submissions</div>
          <div className="text-2xl font-bold text-gray-900 mt-2">3</div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="text-xs text-gray-500">In Review</div>
          <div className="text-2xl font-bold text-gray-900 mt-2">1</div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="text-xs text-gray-500">Approved</div>
          <div className="text-2xl font-bold text-gray-900 mt-2">1</div>
        </div>
      </div>

      {/* Tabel / Daftar Recent Submissions */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <h2 className="text-sm font-semibold text-gray-900 mb-4">Recent submissions</h2>
        <div className="divide-y divide-gray-100">
          {submissions.map((sub) => (
            <div key={sub.id} className="py-4 flex justify-between items-center first:pt-0 last:pb-0">
              <div>
                <h3 className="text-xs font-semibold text-gray-800">{sub.title}</h3>
                <p className="text-[11px] text-gray-400 mt-0.5">{sub.date}</p>
              </div>
              <span className={`px-2.5 py-1 rounded-full text-[11px] font-medium border ${sub.statusStyle}`}>
                {sub.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}