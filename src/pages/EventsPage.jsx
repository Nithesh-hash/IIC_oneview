import { useEffect, useState } from 'react';
import { Calendar } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ROLES } from '../constants/roles';
import { listEvents } from '../services/integrations/integrationService';
import { PageHeader } from '../components/common/PageHeader';
import { EmptyState } from '../components/common/EmptyState';
import { StatusBadge } from '../components/common/StatusBadge';
import { formatDate, formatDateTime } from '../utils/formatters';

export function EventsPage() {
  const { role, domainId } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const scopedDomain = role === ROLES.DOMAIN_HEAD ? domainId : null;
        const data = await listEvents({ domainId: scopedDomain });
        if (active) setEvents(data);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [role, domainId]);

  return (
    <div>
      <PageHeader
        title="Events"
        subtitle="Centralised event overview from OneView and integrated IIC applications."
      />

      {loading ? (
        <div className="h-56 animate-pulse rounded-md border border-slate-200 bg-white" />
      ) : events.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No events recorded"
          description="Events will appear here once synchronised from Smart Attendance / OD Tracker or created in OneView."
        />
      ) : (
        <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Event ID</th>
                <th className="px-4 py-3">Event Name</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Last Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {events.map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">
                    {ev.eventCode || ev.id}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">{ev.name}</td>
                  <td className="px-4 py-3 text-slate-700">{formatDate(ev.date)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge label={ev.sourceApp || 'OneView'} variant="info" />
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {formatDateTime(ev.updatedAt)}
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
