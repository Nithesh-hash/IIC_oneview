import { Clock, AlertTriangle, CheckCircle2, WifiOff } from 'lucide-react';
import { formatDateTime } from '../../utils/formatters';

const STATE_CONFIG = {
  live: {
    icon: CheckCircle2,
    classes: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    label: 'Live Data',
  },
  synced: {
    icon: Clock,
    classes: 'border-slate-200 bg-white text-slate-700',
    label: 'Last Synchronised Snapshot',
  },
  stale: {
    icon: AlertTriangle,
    classes: 'border-amber-200 bg-amber-50 text-amber-800',
    label: 'Source Unavailable — Showing Last Valid Snapshot',
  },
  unavailable: {
    icon: WifiOff,
    classes: 'border-rose-200 bg-rose-50 text-rose-800',
    label: 'Source Data Unavailable',
  },
};

export function DataFreshnessBanner({
  state = 'synced',
  sourceName,
  lastSyncedAt,
  message,
}) {
  const cfg = STATE_CONFIG[state] || STATE_CONFIG.synced;
  const Icon = cfg.icon;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs ${cfg.classes}`}
    >
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 shrink-0" />
        <span className="font-semibold">{cfg.label}</span>
        {sourceName && <span className="text-slate-500">• {sourceName}</span>}
        {message && <span>— {message}</span>}
      </div>
      <div className="font-mono text-[11px] opacity-80">
        Last sync: {lastSyncedAt ? formatDateTime(lastSyncedAt) : 'Not yet synchronised'}
      </div>
    </div>
  );
}
