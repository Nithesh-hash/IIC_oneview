import { useEffect, useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ROLES } from '../constants/roles';
import { listMembers, listDomains } from '../services/members/memberService';
import { listAttendanceSummaries } from '../services/integrations/integrationService';
import { PageHeader } from '../components/common/PageHeader';
import { EmptyState } from '../components/common/EmptyState';

export function EngagementPage() {
  const { role, domainId } = useAuth();
  const [members, setMembers] = useState([]);
  const [domains, setDomains] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [domainFilter, setDomainFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const scopedDomain = role === ROLES.DOMAIN_HEAD ? domainId : null;
        const [m, d, a] = await Promise.all([
          listMembers({ domainId: scopedDomain }),
          listDomains(),
          listAttendanceSummaries(),
        ]);
        if (active) {
          setMembers(m);
          setDomains(d);
          setAttendance(a);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [role, domainId]);

  const rows = useMemo(() => {
    return members
      .filter((m) => domainFilter === 'all' || m.domainId === domainFilter)
      .map((m) => {
        const memberAtt = attendance.filter(
          (a) => a.regNo && m.regNo && a.regNo.toUpperCase() === m.regNo.toUpperCase()
        );
        const attended = memberAtt.filter((a) => a.attendanceStatus === 'present').length;
        const total = memberAtt.length;
        const rate = total > 0 ? Math.round((attended / total) * 100) : null;
        return { ...m, attended, total, rate };
      });
  }, [members, attendance, domainFilter]);

  return (
    <div>
      <PageHeader
        title="Engagement Analytics"
        subtitle="Transparent participation metrics calculated directly from synchronised event attendance."
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 bg-white p-3 text-xs text-slate-600">
        <div>
          <span className="font-semibold text-slate-800">Calculation Method:</span> Participation
          Rate = (Events Attended ÷ Total Tracked Events) × 100. No arbitrary AI scores.
        </div>
        {role !== ROLES.DOMAIN_HEAD && (
          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700"
          >
            <option value="all">All Domains</option>
            {domains.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <div className="h-56 animate-pulse rounded-md border border-slate-200 bg-white" />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No engagement data available"
          description="Engagement metrics will populate once members and event attendance records are available."
        />
      ) : (
        <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Reg. No</th>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Events Attended</th>
                <th className="px-4 py-3">Tracked Events</th>
                <th className="px-4 py-3">Participation Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">{r.regNo || '—'}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{r.name}</td>
                  <td className="px-4 py-3 text-slate-700">{r.attended}</td>
                  <td className="px-4 py-3 text-slate-700">{r.total}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {r.rate !== null ? `${r.rate}%` : '—'}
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
