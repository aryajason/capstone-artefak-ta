import { Search, ChevronDown, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function RepositoryPage() {
  const artifacts = [
    {
      id: 1,
      title: 'Open-source Toolkit for Participatory Urban Heat Mapping',
      author: 'Aisha Rahman',
      programme: 'MSc Urban Informatics',
      year: '2026',
      type: 'Dataset, code, and facilitation materials',
      access: 'Open access',
    },
    {
      id: 2,
      title: 'Machine Learning Methods for Early Detection of Coastal Erosion',
      author: 'Jonas Eriksen',
      programme: 'PhD Environmental Science',
      year: '2026',
      type: 'Model weights and geospatial dataset',
      access: 'Open access',
    },
    {
      id: 3,
      title: 'Preserving Oral Histories through Community-led Digital Archives',
      author: 'Sofia Alvarez',
      programme: 'MA Digital Humanities',
      year: '2025',
      type: 'Audio archive and metadata schema',
      access: 'Open access',
    },
    {
      id: 4,
      title: 'Robotic Fabrication Strategies for Low-carbon Timber Structures',
      author: "Liam O'Connor",
      programme: 'MArch Architecture',
      year: '2025',
      type: 'CAD files, simulations, and build log',
      access: 'Open access',
    },
  ];

  return (
    <div className="p-8 space-y-6 max-w-7xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Browse Artifacts</h1>
        <p className="text-xs text-gray-500 mt-2">
          Discover verified research artifacts from the Department of Computer Science and Electronics.
        </p>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
        <input 
          type="text" 
          placeholder="Search by artifact title, author, or keyword" 
          className="w-full pl-11 pr-4 py-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-gray-300 shadow-sm"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <button className="flex items-center space-x-2 px-4 py-2 text-xs border border-gray-200 rounded-md bg-white hover:bg-gray-50 text-gray-600">
          <span>All disciplines</span>
          <ChevronDown size={14} />
        </button>
        <button className="flex items-center space-x-2 px-4 py-2 text-xs border border-gray-200 rounded-md bg-white hover:bg-gray-50 text-gray-600">
          <span>All years</span>
          <ChevronDown size={14} />
        </button>
        <button className="flex items-center space-x-2 px-4 py-2 text-xs border border-gray-200 rounded-md bg-white hover:bg-gray-50 text-gray-600">
          <span>Access policy</span>
          <ChevronDown size={14} />
        </button>
        <button className="flex items-center space-x-2 px-4 py-2 text-xs border border-gray-200 rounded-md bg-white hover:bg-gray-50 text-gray-600">
          <span>Artifact type</span>
          <ChevronDown size={14} />
        </button>
      </div>

      {/* List */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-900">128 artifacts</h2>
        </div>
        <div className="divide-y divide-gray-100">
          {artifacts.map((artifact) => (
            <Link key={artifact.id} href={`/dashboard/repository/${artifact.id}`} className="px-6 py-5 flex flex-col md:flex-row md:justify-between md:items-center hover:bg-gray-50 block transition gap-4">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">{artifact.title}</h3>
                <p className="text-[11px] text-gray-500 mt-1">
                  {artifact.author} • {artifact.programme} • {artifact.year}
                </p>
                <p className="text-[11px] text-gray-400 mt-1">{artifact.type}</p>
              </div>
              <div className="flex items-center space-x-2 text-xs font-medium text-gray-700 whitespace-nowrap">
                <span>{artifact.access}</span>
                <ArrowRight size={14} />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
