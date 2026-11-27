'use client';

import { useEffect, useState } from 'react';
import { Search, ArrowRight, Globe, Lock, Shield } from 'lucide-react';
import Link from 'next/link';
import { fetchPublicArtifacts, PublicArtifactSummary } from '../lib/repository';

export function RepositoryBrowser({ basePath }: { basePath: string }) {
  const [artifacts, setArtifacts] = useState<PublicArtifactSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      setErrorMsg('');
      fetchPublicArtifacts({
        q: searchQuery.trim() || undefined,
        year: yearFilter || undefined,
        pageSize: 30,
      })
        .then((res) => {
          setArtifacts(res.items ?? []);
          setTotal(res.total ?? 0);
        })
        .catch((err) => {
          setErrorMsg(err?.message || 'Failed to load verified artifacts.');
          setArtifacts([]);
          setTotal(0);
        })
        .finally(() => setLoading(false));
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery, yearFilter]);

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Browse Verified Artifacts</h1>
        <p className="text-xs text-gray-500 mt-2">
          Discover verified research artifacts from the Department of Computer Science and Electronics, UGM.
        </p>
      </div>

      {/* Search & Year Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by artifact title, author, abstract, or keyword..."
            className="w-full pl-11 pr-4 py-2.5 text-xs bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-gray-300 shadow-sm text-gray-900"
          />
        </div>
        <select
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
          className="px-4 py-2.5 text-xs border border-gray-200 rounded-lg bg-white text-gray-700 shadow-sm focus:outline-none"
        >
          <option value="">All years</option>
          <option value="2026">2026</option>
          <option value="2025">2025</option>
          <option value="2024">2024</option>
        </select>
      </div>

      {/* List */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-900">
            {loading ? 'Searching repository...' : `${total} verified artifact(s)`}
          </h2>
        </div>

        {loading ? (
          <div className="p-6 text-xs text-gray-400">Loading verified artifacts...</div>
        ) : errorMsg ? (
          <div className="p-6 text-xs text-red-600">{errorMsg}</div>
        ) : artifacts.length === 0 ? (
          <div className="p-6 text-xs text-gray-400">No verified artifacts found matching your search.</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {artifacts.map((artifact) => (
              <Link
                key={artifact.id}
                href={`${basePath}/${artifact.id}`}
                className="px-6 py-5 flex flex-col md:flex-row md:justify-between md:items-center hover:bg-gray-50 block transition gap-4"
              >
                <div className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-gray-900">{artifact.title}</h3>
                  <p className="text-[11px] text-gray-500">
                    {artifact.student.name} • {artifact.student.programme} • {artifact.year} • Advisor: {artifact.advisor}
                  </p>
                  {artifact.keywords && artifact.keywords.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {artifact.keywords.map((kw, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-[10px]"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center space-x-3 text-xs font-medium whitespace-nowrap">
                  {artifact.accessPolicy === 'PUBLIC' ? (
                    <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px]">
                      <Globe size={12} />
                      <span>Campus Wide</span>
                    </span>
                  ) : artifact.accessPolicy === 'INTERNAL' ? (
                    <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px]">
                      <Lock size={12} />
                      <span>UGM Internal</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-gray-100 text-gray-700 border border-gray-200 text-[11px]">
                      <Shield size={12} />
                      <span>Private</span>
                    </span>
                  )}
                  <ArrowRight size={14} className="text-gray-400" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}