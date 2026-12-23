import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ROLE_LABELS, canAccessAdminSettings } from '../constants/roles';
import { listAuditLogs } from '../services/integrations/integrationService';
import { PageHeader } from '../components/common/PageHeader';
import { StatusBadge } from '../components/common/StatusBadge';
import { formatDateTime } from '../utils/formatters';

export function SettingsPage() {
  const { memberProfile, role } = useAuth();
  const [auditLogs, setAuditLogs] = useState([]);

  useEffect(() => {
    if (!canAccessAdminSettings(role)) return;
    listAuditLogs(25).then(setAuditLogs).catch(() => {});
  }, [role]);

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="Account profile, role permissions, and administrative audit records."
      />

      <div className="space-y-6">
        <div className="rounded-md border border-slate-200 bg-white p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Your Profile &amp; Access</h2>
          <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-slate-500">Name</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{memberProfile?.name || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Email</dt>
              <dd className="mt-0.5 text-slate-900">{memberProfile?.email || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Assigned Role</dt>
              <dd className="mt-0.5">
                <StatusBadge label={ROLE_LABELS[role] || role} variant="navy" />
              </dd>
            </div>
          </dl>
        </div>

        {canAccessAdminSettings(role) && (
          <div className="rounded-md border border-slate-200 bg-white p-5">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">Recent Audit Logs</h2>
            {auditLogs.length === 0 ? (
              <p className="text-xs text-slate-500">No audit records recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Timestamp</th>
                      <th className="px-3 py-2">Actor</th>
                      <th className="px-3 py-2">Action</th>
                      <th className="px-3 py-2">Target</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="px-3 py-2 text-slate-500">
                          {formatDateTime(log.timestamp)}
                        </td>
                        <td className="px-3 py-2 font-medium text-slate-900">{log.actorEmail}</td>
                        <td className="px-3 py-2 text-slate-700">{log.action}</td>
                        <td className="px-3 py-2 font-mono text-slate-600">{log.targetId}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
