import { Search, ChevronDown, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function AdminSubmissionsPage() {
  const submissions = [
    {
      id: 1,
      title: 'Tangible Interfaces for Collaborative Climate Data Exploration',
      student: 'Maya Chen',
      date: '18 Sep 2026',
      status: 'In Review',
      statusStyle: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    {
      id: 2,
      title: 'Privacy-preserving Learning for Medical Image Classification',
      student: 'Dimas Saputra',
      date: '16 Sep 2026',
      status: 'Approved',
      statusStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      id: 3,
      title: 'Accessible Wayfinding in Complex Campus Environments',
      student: 'Nadia Putri',
      date: '12 Sep 2026',
      status: 'Rejected',
      statusStyle: 'bg-rose-50 text-rose-700 border-rose-200',
    },
    {
      id: 4,
      title: 'Energy-aware Scheduling for Edge Computing',
      student: 'Arif Nugroho',
      date: '09 Sep 2026',
      status: 'In Review',
      statusStyle: 'bg-amber-50 text-amber-700 border-amber-200',
    },
  ];

  return (
    <div className="p-8 space-y-6 max-w-6xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Submissions</h1>
        <p className="text-xs text-gray-500 mt-1">
          Search and review all student artifact submissions.
        </p>
      </div>

      {/* Filters */}
      <div className="flex space-x-4">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input 
            type="text" 
            placeholder="Search by student or artifact title" 
            className="w-full pl-9 pr-4 py-2 text-xs border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-gray-300 shadow-sm"
          />
        </div>
        <button className="flex items-center space-x-2 px-4 py-2 text-xs border border-gray-200 rounded-md bg-white hover:bg-gray-50 text-gray-600 shadow-sm">
          <span>All statuses</span>
          <ChevronDown size={14} />
        </button>
      </div>

      {/* List */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-900">All submissions</h2>
        </div>
        <div className="divide-y divide-gray-100">
          {submissions.map((sub) => (
            <Link key={sub.id} href={`/admin/submissions/${sub.id}`} className="px-6 py-4 flex justify-between items-center hover:bg-gray-50 block transition">
              <div>
                <h3 className="text-sm font-semibold text-gray-800">{sub.title}</h3>
                <p className="text-[11px] text-gray-400 mt-1">{sub.student}</p>
              </div>
              <div className="flex items-center space-x-6">
                <span className="text-xs text-gray-400">{sub.date}</span>
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-medium border ${sub.statusStyle} w-24 text-center`}>
                  {sub.status}
                </span>
                <ArrowRight size={14} className="text-gray-400 hover:text-gray-600" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
