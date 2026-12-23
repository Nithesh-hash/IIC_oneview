import { useEffect, useState } from 'react';
import { ExternalLink, Blocks } from 'lucide-react';
import { listIntegrations } from '../services/integrations/integrationService';
import { PageHeader } from '../components/common/PageHeader';
import { StatusBadge } from '../components/common/StatusBadge';
import { formatDateTime } from '../utils/formatters';

const DEFAULT_APPS = [
  {
    id: 'smart_attendance',
    name: 'Smart Attendance Segregator',
    url: import.meta.env.VITE_SMART_ATTENDANCE_URL || 'https://smart-att-iic.web.app/',
    categories: ['Event Attendance', 'Student Participation', 'Attendance Segregation'],
  },
  {
    id: 'od_tracker',
    name: 'OD Tracking System',
    url: import.meta.env.VITE_OD_TRACKER_URL || 'https://od-tracker-iic.web.app/',
    categories: ['OD Event Records', 'Student OD Status', 'Processing State'],
  },
];

export function IntegrationsPage() {
  const [integrations, setIntegrations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const data = await listIntegrations();
        if (active) setIntegrations(data);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const mergedApps = DEFAULT_APPS.map((app) => {
    const live = integrations.find((i) => i.id === app.id);
    return {
      ...app,
      status: live?.status || 'not_configured',
      lastSyncAt: live?.lastSyncAt || null,
      lastResult: live?.lastResult || 'Awaiting cross-project IAM & schema verification',
    };
  });

  return (
    <div>
      <PageHeader
        title="Integrated Applications"
        subtitle="Independent IIC Firebase applications connected to OneView via secure server-side adapters."
      />

      {loading ? (
        <div className="h-48 animate-pulse rounded-md border border-slate-200 bg-white" />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {mergedApps.map((app) => (
            <div key={app.id} className="rounded-md border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded bg-slate-100 text-navy-900">
                    <Blocks className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">{app.name}</h3>
                    <p className="font-mono text-[11px] text-slate-500">{app.url}</p>
                  </div>
                </div>
                <StatusBadge
                  label={app.status}
                  variant={app.status === 'connected' ? 'success' : 'warning'}
                />
              </div>

              <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Last Successful Sync</span>
                  <span className="font-mono text-slate-800">{formatDateTime(app.lastSyncAt)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Last Sync Result</span>
                  <span className="text-slate-800">{app.lastResult}</span>
                </div>
                <div className="pt-1">
                  <span className="text-slate-500">Data Categories:</span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {app.categories.map((cat) => (
                      <span
                        key={cat}
                        className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <a
                  href={app.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Open Application
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
