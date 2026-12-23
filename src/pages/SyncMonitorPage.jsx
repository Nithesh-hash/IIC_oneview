import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { listSyncLogs, triggerManualSync } from '../services/integrations/integrationService';
import { PageHeader } from '../components/common/PageHeader';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { formatDateTime } from '../utils/formatters';

export function SyncMonitorPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);
  const [message, setMessage] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await listSyncLogs();
      setLogs(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleTrigger = async (sourceKey) => {
    setTriggering(true);
    setMessage(null);
    try {
      await triggerManualSync(sourceKey);
      setMessage(`Synchronisation triggered for ${sourceKey}.`);
      await load();
    } catch (err) {
      setMessage(err.message || 'Failed to trigger synchronisation.');
    } finally {
      setTriggering(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Synchronisation Monitor"
        subtitle="Scheduled and manual synchronisation health, execution logs, and error diagnostics."
        actions={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleTrigger('smart_attendance')}
              disabled={triggering}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${triggering ? 'animate-spin' : ''}`} />
              Sync Smart Attendance
            </button>
            <button
              type="button"
              onClick={() => handleTrigger('od_tracker')}
              disabled={triggering}
              className="inline-flex items-center gap-1.5 rounded-md bg-navy-950 px-3 py-1.5 text-xs font-medium text-white hover:bg-navy-900 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${triggering ? 'animate-spin' : ''}`} />
              Sync OD Tracker
            </button>
          </div>
        }
      />

      {message && (
        <div className="mb-4 rounded-md border border-slate-200 bg-white p-3 text-xs text-slate-700">
          {message}
        </div>
      )}

      {loading ? (
        <div className="h-56 animate-pulse rounded-md border border-slate-200 bg-white" />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={RefreshCw}
          title="No synchronisation logs yet"
          description="Logs will appear here once scheduled or manual Cloud Function syncs execute."
        />
      ) : (
        <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Started</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Records Processed</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">{log.sourceKey}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {formatDateTime(log.startedAt)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      label={log.status || 'unknown'}
                      variant={log.status === 'success' ? 'success' : 'danger'}
                    />
                  </td>
                  <td className="px-4 py-3 text-slate-700">{log.recordsProcessed ?? 0}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{log.message || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
