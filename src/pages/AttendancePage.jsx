import { useEffect, useState } from 'react';
import { ClipboardCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ROLES } from '../constants/roles';
import { listAttendanceSummaries } from '../services/integrations/integrationService';
import { PageHeader } from '../components/common/PageHeader';
import { EmptyState } from '../components/common/EmptyState';
import { StatusBadge } from '../components/common/StatusBadge';
import { DataFreshnessBanner } from '../components/common/DataFreshnessBanner';
import { formatDate } from '../utils/formatters';

export function AttendancePage() {
  const { role, memberProfile } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const regNo = role === ROLES.MEMBER ? memberProfile?.regNo || '__none__' : null;
        const data = await listAttendanceSummaries({ regNo });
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
        title="Attendance Insights"
        subtitle="Event attendance records synchronised from Smart Attendance Segregator."
      />

      <div className="mb-4">
        <DataFreshnessBanner
          state="synced"
          sourceName="Smart Attendance Segregator"
          message="Attendance status is maintained independently from OD processing status."
        />
      </div>

      {loading ? (
        <div className="h-56 animate-pulse rounded-md border border-slate-200 bg-white" />
      ) : records.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No attendance records available"
          description="Attendance summaries will appear once Smart Attendance synchronisation is configured and executed."
        />
      ) : (
        <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Reg. No</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Attendance Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {records.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">{r.regNo || '—'}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {r.eventName || r.eventId}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(r.eventDate)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      label={r.attendanceStatus || 'Unknown'}
                      variant={r.attendanceStatus === 'present' ? 'success' : 'neutral'}
                    />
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
