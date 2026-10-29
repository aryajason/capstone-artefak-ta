import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function AdminDashboard() {
  // Hardcoded data pengajuan untuk admin
  const adminSubmissions = [
    {
      id: 1,
      title: 'Tangible Interfaces for Collaborative Climate Data Exploration',
      author: 'Maya Chen',
      date: '18 Sep 2026',
      status: 'In Review',
      statusStyle: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    {
      id: 2,
      title: 'Privacy-preserving Learning for Medical Image Classification',
      author: 'Dimas Saputra',
      date: '16 Sep 2026',
      status: 'Approved',
      statusStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      id: 3,
      title: 'Accessible Wayfinding in Complex Campus Environments',
      author: 'Nadia Putri',
      date: '12 Sep 2026',
      status: 'Rejected',
      statusStyle: 'bg-rose-50 text-rose-700 border-rose-200',
    },
  ];

  return (
    <div className="p-8 space-y-6 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-xs text-gray-500 mt-1">
          Review repository activity and recently submitted thesis artifacts.
        </p>
      </div>

      {/* Statistik 4 Card */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="text-xs text-gray-500">Total Submissions</div>
          <div className="text-2xl font-bold text-gray-900 mt-2">128</div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="text-xs text-gray-500">In Review</div>
          <div className="text-2xl font-bold text-gray-900 mt-2">14</div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="text-xs text-gray-500">Approved</div>
          <div className="text-2xl font-bold text-gray-900 mt-2">103</div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="text-xs text-gray-500">Rejected</div>
          <div className="text-2xl font-bold text-gray-900 mt-2">11</div>
        </div>
      </div>

      {/* Tabel Recent Submissions Admin */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <h2 className="text-sm font-semibold text-gray-900 mb-4">Recent Submissions</h2>
        <div className="divide-y divide-gray-100">
          {adminSubmissions.map((sub) => (
            <Link key={sub.id} href={`/admin/submissions/${sub.id}`} className="py-4 flex justify-between items-center hover:bg-gray-50/50 transition px-2 rounded-lg first:pt-0 last:pb-0 block">
              <div>
                <h3 className="text-xs font-semibold text-gray-800">{sub.title}</h3>
                <p className="text-[11px] text-gray-400 mt-0.5">{sub.author}</p>
              </div>
              <div className="flex items-center space-x-4">
                <span className="text-xs text-gray-400">{sub.date}</span>
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-medium border ${sub.statusStyle} w-24 text-center`}>
                  {sub.status}
                </span>
                <ArrowRight size={14} className="text-gray-400 hover:text-gray-600 cursor-pointer" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}