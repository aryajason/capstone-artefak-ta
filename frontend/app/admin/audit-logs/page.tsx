'use client';

import { useEffect, useState } from 'react';
import { AuditLogItem, fetchAdminAuditLogs } from '../../../lib/admin';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [actionFilter, setActionFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchAdminAuditLogs({
      action: actionFilter || undefined,
      pageSize: 50,
    })
      .then((res) => setLogs(res.items))
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  }, [actionFilter]);

  return (
    <div className="p-8 space-y-6 max-w-7xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Audit Logs</h1>
          <p className="text-xs text-gray-500 mt-1">
            Trace submission status changes, metadata edits, and confirmation code checks.
          </p>
        </div>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="px-4 py-2 text-xs border border-gray-200 rounded-md bg-white text-gray-700 shadow-sm focus:outline-none"
        >
          <option value="">All actions</option>
          <option value="STATUS_CHANGE">STATUS_CHANGE</option>
          <option value="METADATA_EDIT">METADATA_EDIT</option>
          <option value="CODE_CHECKED">CODE_CHECKED</option>
          <option value="CODE_REVOKED">CODE_REVOKED</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-900">Activity history</h2>
        </div>

        {loading ? (
          <div className="p-6 text-xs text-gray-400">Loading audit logs...</div>
        ) : logs.length === 0 ? (
          <div className="p-6 text-xs text-gray-400">No audit log entries found.</div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                <th className="px-6 py-4 font-semibold">Submission</th>
                <th className="px-6 py-4 font-semibold">Actor</th>
                <th className="px-6 py-4 font-semibold">Action</th>
                <th className="px-6 py-4 font-semibold">Transition / Details</th>
                <th className="px-6 py-4 font-semibold">Date and time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50/50 transition">
                  <td className="px-6 py-4 font-medium text-gray-900">
                    {log.submission?.title || '—'}
                  </td>
                  <td className="px-6 py-4">
                    {log.actor ? `${log.actor.name} (${log.actor.role})` : 'System'}
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-0.5 bg-gray-100 rounded text-[11px] font-mono">
                      {log.action}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {log.oldStatus || log.newStatus
                      ? `${log.oldStatus || 'NEW'} → ${log.newStatus}`
                      : log.details
                      ? JSON.stringify(log.details)
                      : '—'}
                  </td>
                  <td className="px-6 py-4 text-gray-500">
                    {new Date(log.createdAt).toLocaleString('en-GB', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}