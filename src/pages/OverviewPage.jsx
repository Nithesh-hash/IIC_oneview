import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Layers, Calendar, ClipboardCheck, FileCheck2, ArrowRight } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { ROLES, ROLE_LABELS } from '../constants/roles';
import { listMembers, listDomains } from '../services/members/memberService';
import { listEvents, listIntegrations } from '../services/integrations/integrationService';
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
  const [integrations, setIntegrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const scopedDomain = role === ROLES.DOMAIN_HEAD ? domainId : null;
        const [m, d, e, i] = await Promise.all([
          role === ROLES.MEMBER ? Promise.resolve([]) : listMembers({ domainId: scopedDomain }),
          listDomains(),
          listEvents({ domainId: scopedDomain, maxResults: 20 }),
          listIntegrations(),
        ]);
        if (!active) return;
        setMembers(m);
        setDomains(d);
        setEvents(e);
        setIntegrations(i);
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
  }, [role, domainId]);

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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {role !== ROLES.MEMBER && (
              <MetricCard
                label={role === ROLES.DOMAIN_HEAD ? 'Domain Members' : 'Registered Members'}
                value={members.length}
                helper={`${members.filter((m) => m.status === 'active').length} active`}
                icon={Users}
              />
            )}
            <MetricCard
              label="IIC Domains"
              value={domains.length}
              helper="Configured organisational units"
              icon={Layers}
            />
            <MetricCard
              label="Tracked Events"
              value={events.length}
              helper="From OneView & integrated sources"
              icon={Calendar}
            />
            <MetricCard
              label="Integrated Apps"
              value={integrations.length}
              helper="Smart Attendance & OD Tracker"
              icon={ClipboardCheck}
            />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-md border border-slate-200 bg-white p-4 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Domain-wise Membership Distribution
                </h2>
                <Link
                  to="/domains"
                  className="inline-flex items-center gap-1 text-xs font-medium text-navy-700 hover:underline"
                >
                  View domains <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              {domainChartData.length === 0 ? (
                <EmptyState
                  icon={Layers}
                  title="No domain data available"
                  description="Configure IIC domains and add members to view domain-wise distribution."
                />
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={domainChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                      <Tooltip />
                      <Bar dataKey="members" fill="#0f213d" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="rounded-md border border-slate-200 bg-white p-4">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">Integration Health</h2>
                <Link
                  to="/integrations"
                  className="inline-flex items-center gap-1 text-xs font-medium text-navy-700 hover:underline"
                >
                  Details <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              {integrations.length === 0 ? (
                <EmptyState
                  icon={FileCheck2}
                  title="No integrations configured"
                  description="Configure Smart Attendance and OD Tracking in Firebase."
                />
              ) : (
                <div className="space-y-3">
                  {integrations.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-md border border-slate-200 bg-slate-50 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-900">
                          {item.name || item.id}
                        </span>
                        <StatusBadge
                          label={item.status || 'unverified'}
                          variant={item.status === 'connected' ? 'success' : 'warning'}
                        />
                      </div>
                      <div className="mt-1.5 text-[11px] text-slate-500">
                        Last sync: {formatDateTime(item.lastSyncAt)}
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
