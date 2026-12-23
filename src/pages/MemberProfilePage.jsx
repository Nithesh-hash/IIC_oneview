import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, RefreshCw, User } from 'lucide-react';
import { getMemberById } from '../services/members/memberService';
import {
  listAttendanceSummaries,
  listOdSummaries,
  fetchLiveMemberInsights,
} from '../services/integrations/integrationService';
import { PageHeader } from '../components/common/PageHeader';
import { StatusBadge } from '../components/common/StatusBadge';
import { DataFreshnessBanner } from '../components/common/DataFreshnessBanner';
import { EmptyState } from '../components/common/EmptyState';
import { ROLE_LABELS } from '../constants/roles';
import { formatDate } from '../utils/formatters';

export function MemberProfilePage() {
  const { memberId } = useParams();
  const [member, setMember] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [odRecords, setOdRecords] = useState([]);
  const [liveState, setLiveState] = useState('synced');
  const [loading, setLoading] = useState(true);
  const [refreshingLive, setRefreshingLive] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const m = await getMemberById(memberId);
        if (!active) return;
        setMember(m);
        if (m) {
          const [att, od] = await Promise.all([
            listAttendanceSummaries({ regNo: m.regNo || null, memberId: m.id }),
            listOdSummaries({ regNo: m.regNo || null, memberId: m.id }),
          ]);
          if (!active) return;
          setAttendance(att);
          setOdRecords(od);
        }
      } catch (err) {
        if (active) setError(err.message || 'Failed to load member profile.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [memberId]);

  const handleLiveRefresh = async () => {
    if (!member?.regNo) return;
    setRefreshingLive(true);
    setError(null);
    try {
      const res = await fetchLiveMemberInsights(member.regNo);
      if (res?.attendance) setAttendance(res.attendance);
      if (res?.odRecords) setOdRecords(res.odRecords);
      setLiveState('live');
    } catch (err) {
      setLiveState('stale');
      setError(err.message || 'Live retrieval unavailable; showing last synchronised snapshot.');
    } finally {
      setRefreshingLive(false);
    }
  };

  if (loading) {
    return <div className="h-64 animate-pulse rounded-md border border-slate-200 bg-white" />;
  }

  if (!member) {
    return (
      <EmptyState
        icon={User}
        title="Member not found"
        description="The requested member record does not exist or you do not have permission to view it."
        action={
          <Link to="/members" className="text-xs font-medium text-navy-700 hover:underline">
            Return to Member Directory
          </Link>
        }
      />
    );
  }

  return (
    <div>
      <div className="mb-3">
        <Link
          to="/members"
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Directory
        </Link>
      </div>

      <PageHeader
        breadcrumb={`OneView Master Record • ${member.regNo || member.id}`}
        title={member.name}
        subtitle={`${member.designation || 'Member'} • ${member.department || 'VIT'}`}
        actions={
          <button
            type="button"
            onClick={handleLiveRefresh}
            disabled={refreshingLive || !member.regNo}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshingLive ? 'animate-spin' : ''}`} />
            {refreshingLive ? 'Fetching Live...' : 'Fetch Live Insights'}
          </button>
        }
      />

      {error && (
        <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          {error}
        </div>
      )}

      {/* Section 1: OneView Master Record */}
      <div className="mb-6 rounded-md border border-slate-200 bg-white p-5">
        <h2 className="mb-4 text-sm font-semibold text-slate-900">
          OneView Master Membership Details
        </h2>
        <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs text-slate-500">Registration Number</dt>
            <dd className="mt-0.5 font-mono font-medium text-slate-900">{member.regNo || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Email</dt>
            <dd className="mt-0.5 text-slate-900">{member.email || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Role</dt>
            <dd className="mt-0.5">
              <StatusBadge label={ROLE_LABELS[member.role] || member.role} variant="navy" />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Domain</dt>
            <dd className="mt-0.5 text-slate-900">{member.domainId || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Reports To</dt>
            <dd className="mt-0.5 text-slate-900">{member.reportsTo || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Joined</dt>
            <dd className="mt-0.5 text-slate-900">{formatDate(member.joinedAt)}</dd>
          </div>
        </dl>
      </div>

      {/* Section 2: Integrated Applications Data */}
      <div className="space-y-4">
        <DataFreshnessBanner
          state={liveState}
          sourceName="Smart Attendance & OD Tracker"
          lastSyncedAt={member.lastSyncedAt}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-md border border-slate-200 bg-white p-4">
            <h3 className="mb-3 text-sm font-semibold text-slate-900">
              Attendance Insights (Smart Attendance)
            </h3>
            {attendance.length === 0 ? (
              <p className="text-xs text-slate-500">
                No attendance records synchronised for this member yet.
              </p>
            ) : (
              <div className="space-y-2">
                {attendance.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex items-center justify-between rounded border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-medium text-slate-900">
                        {rec.eventName || rec.eventId}
                      </div>
                      <div className="text-slate-500">{formatDate(rec.eventDate)}</div>
                    </div>
                    <StatusBadge
                      label={rec.attendanceStatus || 'Unknown'}
                      variant={rec.attendanceStatus === 'present' ? 'success' : 'neutral'}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-md border border-slate-200 bg-white p-4">
            <h3 className="mb-3 text-sm font-semibold text-slate-900">
              OD Processing Status (OD Tracker)
            </h3>
            {odRecords.length === 0 ? (
              <p className="text-xs text-slate-500">
                No OD records synchronised for this member yet.
              </p>
            ) : (
              <div className="space-y-2">
                {odRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex items-center justify-between rounded border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-medium text-slate-900">
                        {rec.eventName || rec.eventId}
                      </div>
                      <div className="text-slate-500">{formatDate(rec.updatedAt)}</div>
                    </div>
                    <StatusBadge
                      label={rec.odStatus || 'Unknown'}
                      variant={rec.odStatus === 'processed' ? 'success' : 'warning'}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
