export default function AuditLogsPage() {
  const logs = [
    {
      id: 1,
      submission: 'ART-2026-0841',
      user: 'Rizky Pratama',
      prevStatus: 'Submitted',
      newStatus: 'In Review',
      date: '18 Sep 2026, 14:32',
    },
    {
      id: 2,
      submission: 'ART-2026-0817',
      user: 'Rizky Pratama',
      prevStatus: 'In Review',
      newStatus: 'Approved',
      date: '16 Sep 2026, 09:18',
    },
    {
      id: 3,
      submission: 'ART-2026-0796',
      user: 'Sari Wulandari',
      prevStatus: 'In Review',
      newStatus: 'Rejected',
      date: '12 Sep 2026, 16:05',
    },
    {
      id: 4,
      submission: 'ART-2026-0762',
      user: 'System',
      prevStatus: 'Submitted',
      newStatus: 'In Review',
      date: '09 Sep 2026, 11:44',
    },
  ];

  return (
    <div className="p-8 space-y-6 max-w-7xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Audit Logs</h1>
        <p className="text-xs text-gray-500 mt-1">
          Trace submission status changes across the repository.
        </p>
      </div>

      {/* Table/List */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-900">Activity history</h2>
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-gray-100 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
              <th className="px-6 py-4 font-semibold">Submission</th>
              <th className="px-6 py-4 font-semibold">User / Admin</th>
              <th className="px-6 py-4 font-semibold">Previous status</th>
              <th className="px-6 py-4 font-semibold">New status</th>
              <th className="px-6 py-4 font-semibold">Date and time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-gray-50/50 transition">
                <td className="px-6 py-4">{log.submission}</td>
                <td className="px-6 py-4">{log.user}</td>
                <td className="px-6 py-4">{log.prevStatus}</td>
                <td className="px-6 py-4">{log.newStatus}</td>
                <td className="px-6 py-4 text-gray-500">{log.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
