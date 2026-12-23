import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Network,
  Layers,
  Calendar,
  ClipboardCheck,
  FileCheck2,
  FileText,
  BarChart3,
  FileSpreadsheet,
  Blocks,
  RefreshCw,
  Settings,
  X,
  ShieldCheck,
} from 'lucide-react';
import { NAV_ITEMS } from '../../constants/navigation';
import { useAuth } from '../../contexts/AuthContext';

const ICON_MAP = {
  LayoutDashboard,
  Users,
  Network,
  Layers,
  Calendar,
  ClipboardCheck,
  FileCheck2,
  FileText,
  BarChart3,
  FileSpreadsheet,
  Blocks,
  RefreshCw,
  Settings,
};

export function Sidebar({ mobileOpen, onClose }) {
  const { role } = useAuth();
  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(role));

  const navContent = (
    <div className="flex h-full flex-col bg-navy-950 text-slate-200">
      <div className="flex h-14 items-center justify-between border-b border-white/10 px-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded bg-white/10 text-white">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-tight text-white">IIC OneView</div>
            <div className="text-[11px] text-slate-400">VIT Institutional Portal</div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3">
        {visibleItems.map((item) => {
          const Icon = ICON_MAP[item.icon] || LayoutDashboard;
          return (
            <NavLink
              key={item.id}
              to={item.path}
              end={item.path === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-md px-3 py-2 text-[13px] font-medium transition-colors ${
                  isActive
                    ? 'bg-white/12 text-white'
                    : 'text-slate-300 hover:bg-white/6 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0 opacity-85" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 px-4 py-3 text-[11px] text-slate-400">
        <div>Unified IIC Management</div>
        <div className="text-slate-500">&amp; Intelligence Platform</div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-slate-200 lg:block">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw]">{navContent}</aside>
        </div>
      )}
    </>
  );
}
