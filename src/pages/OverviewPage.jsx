import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Layers, Calendar, ClipboardCheck, FileCheck2, ArrowRight } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { ROLES, ROLE_LABELS } from '../constants/roles';
import { listMembers, listDomains } from '../services/members/memberService';
import {
  listEvents,
  listAttendanceSummaries,
  listOdSummaries,
} from '../services/integrations/integrationService';
import { IIC_ROSTER } from '../constants/iicRoster';
import { PageHeader } from '../components/common/PageHeader';
import { MetricCard } from '../components/common/MetricCard';
import { EmptyState } from '../components/common/EmptyState';
import { StatusBadge } from '../components/common/StatusBadge';
import { formatDateTime } from '../utils/formatters';

export function OverviewPage() {
  const { role, domainId, memberProfile } = useAuth();
  const [members, setMembers] = useState([]);
  const [domains, setDomains] = useState([]);
  const [events, setEvents] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [odRecords, setOdRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const scopedDomain = role === ROLES.DOMAIN_HEAD ? domainId : null;
        const regNo = memberProfile?.regNo || null;
        const [m, d, e, att, od] = await Promise.all([
          role === ROLES.MEMBER ? Promise.resolve([]) : listMembers({ domainId: scopedDomain }).catch(() => []),
          listDomains().catch(() => []),
          listEvents({ domainId: scopedDomain, maxResults: 20 }).catch(() => []),
          regNo ? listAttendanceSummaries({ regNo }).catch(() => []) : Promise.resolve([]),
          regNo ? listOdSummaries({ regNo }).catch(() => []) : Promise.resolve([]),
        ]);
        if (!active) return;
        const fallbackDomains = [
          { id: 'startup', code: 'STARTUP', name: 'Startup' },
          { id: 'innovations', code: 'INNOV', name: 'Innovations' },
          { id: 'external-affairs', code: 'EXT', name: 'External Affairs' },
          { id: 'events', code: 'EVENTS', name: 'Events' },
          { id: 'design-social-media', code: 'DESIGN', name: 'Design & Social Media' },
          { id: 'editorial', code: 'EDIT', name: 'Editorial' },
        ];
        const rosterMembers = Object.entries(IIC_ROSTER).map(([r, info]) => ({
          id: r,
          regNo: r,
          ...info,
        }));
        setMembers(m.length > 0 ? m : rosterMembers);
        setDomains(d.length > 0 ? d : fallbackDomains);
        setEvents(e);
        setAttendance(att);
        setOdRecords(od);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load overview data.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [role, domainId, memberProfile]);

  const domainChartData = domains.map((d) => ({
    name: d.code || d.name,
    members: members.filter((m) => m.domainId === d.id).length,
  }));

  return (
    <div>
      <PageHeader
        breadcrumb={`Role: ${ROLE_LABELS[role] || role}`}
        title={
          role === ROLES.MEMBER
            ? `Welcome, ${memberProfile?.name || 'Member'}`
            : 'Organisation Overview'
        }
        subtitle="Centralised IIC operational summary across membership, domains, events, and integrated systems."
      />

      {error && (
        <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-24 animate-pulse rounded-md border border-slate-200 bg-white" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {role !== ROLES.MEMBER && (
              <MetricCard
                label={role === ROLES.DOMAIN_HEAD ? 'Domain Members' : 'Registered Members'}
                value={members.length}
                helper={`${members.filter((m) => m.status === 'active').length} active`}
                icon={Users}
              />
            )}
            <MetricCard
              label="Events Conducted"
              value={attendance.length}
              helper="From Smart Attendance"
              icon={Calendar}
            />
            <MetricCard
              label="Attendance Percentage"
              value={
                attendance.length > 0
                  ? `${Math.round(
                      (attendance.filter((a) => (a.attendanceStatus || '').toLowerCase() === 'present').length /
                        attendance.length) *
                        100
                    )}%`
                  : '0%'
              }
              helper={`${attendance.filter((a) => (a.attendanceStatus || '').toLowerCase() === 'present').length} of ${attendance.length} present`}
              icon={ClipboardCheck}
            />
            <MetricCard
              label="OD Records"
              value={odRecords.length}
              helper="From OD Tracker"
              icon={FileCheck2}
            />
          </div>

          <div className="mt-6">
            <div className="rounded-md border border-slate-200 bg-white p-4">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">Your Recent OD Records</h2>
                <Link
                  to="/od-tracking"
                  className="inline-flex items-center gap-1 text-xs font-medium text-navy-700 hover:underline"
                >
                  View all <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              {odRecords.length === 0 ? (
                <EmptyState
                  icon={FileCheck2}
                  title="No OD records yet"
                  description="Your OD records from OD Tracker will appear here."
                />
              ) : (
                <div className="space-y-3">
                  {odRecords.slice(0, 4).map((item) => (
                    <div
                      key={item.id}
                      className="rounded-md border border-slate-200 bg-slate-50 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-slate-900">
                          {item.eventName}
                        </span>
                        <StatusBadge label={item.odStatus || 'Available'} variant="warning" />
                      </div>
                      <div className="mt-1 text-[11px] text-slate-500">
                        {item.odDate || '—'} {item.startTime ? `• ${item.startTime} – ${item.endTime}` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
