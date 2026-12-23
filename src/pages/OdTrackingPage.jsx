import { useEffect, useState } from 'react';
import { FileCheck2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ROLES } from '../constants/roles';
import { listOdSummaries } from '../services/integrations/integrationService';
import { PageHeader } from '../components/common/PageHeader';
import { EmptyState } from '../components/common/EmptyState';
import { StatusBadge } from '../components/common/StatusBadge';
import { DataFreshnessBanner } from '../components/common/DataFreshnessBanner';
import { formatDateTime } from '../utils/formatters';

export function OdTrackingPage() {
  const { role, memberProfile } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const regNo = role === ROLES.MEMBER ? memberProfile?.regNo || '__none__' : null;
        const data = await listOdSummaries({ regNo });
        if (active) setRecords(data);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [role, memberProfile]);

  return (
    <div>
      <PageHeader
        title="OD Tracking"
        subtitle="On-Duty (OD) processing status synchronised from OD Tracking System."
      />

      <div className="mb-4">
        <DataFreshnessBanner
          state="synced"
          sourceName="OD Tracking System"
          message="OD processing status is tracked separately from event attendance."
        />
      </div>

      {loading ? (
        <div className="h-56 animate-pulse rounded-md border border-slate-200 bg-white" />
      ) : records.length === 0 ? (
        <EmptyState
          icon={FileCheck2}
          title="No OD records available"
          description="OD processing records will appear once OD Tracking synchronisation is configured and executed."
        />
      ) : (
        <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Reg. No</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">OD Status</th>
                <th className="px-4 py-3">Last Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {records.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">{r.regNo || '—'}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {r.eventName || r.eventId}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      label={r.odStatus || 'Unknown'}
                      variant={r.odStatus === 'processed' ? 'success' : 'warning'}
                    />
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {formatDateTime(r.updatedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
