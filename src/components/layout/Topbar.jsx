import { Menu, LogOut, UserCircle2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { ROLE_LABELS } from '../../constants/roles';
import { StatusBadge } from '../common/StatusBadge';

export function Topbar({ onOpenMenu }) {
  const { memberProfile, role, signOut } = useAuth();

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="hidden text-xs font-medium text-slate-500 sm:block">
          Institution&apos;s Innovation Council (IIC) • VIT
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2.5">
          <UserCircle2 className="h-5 w-5 text-slate-400" />
          <div className="hidden text-right sm:block">
            <div className="text-xs font-semibold text-slate-900">
              {memberProfile?.name || 'Authenticated User'}
            </div>
            <div className="text-[11px] text-slate-500">
              {memberProfile?.regNo || memberProfile?.email || ''}
            </div>
          </div>
          <StatusBadge label={ROLE_LABELS[role] || role} variant="navy" />
        </div>

        <button
          type="button"
          onClick={signOut}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          title="Sign out"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </header>
  );
}
