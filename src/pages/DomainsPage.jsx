import { useEffect, useState } from 'react';
import { Layers, Plus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { canAccessAdminSettings } from '../constants/roles';
import { listDomains, listMembers, createDomain } from '../services/members/memberService';
import { PageHeader } from '../components/common/PageHeader';
import { EmptyState } from '../components/common/EmptyState';
import { StatusBadge } from '../components/common/StatusBadge';

export function DomainsPage() {
  const { role } = useAuth();
  const [domains, setDomains] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [d, m] = await Promise.all([listDomains(), listMembers()]);
      setDomains(d);
      setMembers(m);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createDomain({ name, code: code.toUpperCase(), description, status: 'active' });
      setShowModal(false);
      setName('');
      setCode('');
      setDescription('');
      await load();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Domains"
        subtitle="IIC operational domains, leadership assignments, and membership counts."
        actions={
          canAccessAdminSettings(role) && (
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-navy-950 px-3 py-2 text-xs font-medium text-white hover:bg-navy-900"
            >
              <Plus className="h-4 w-4" />
              Add Domain
            </button>
          )
        }
      />

      {loading ? (
        <div className="h-48 animate-pulse rounded-md border border-slate-200 bg-white" />
      ) : domains.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No domains configured"
          description="Create IIC domains to organise members, coordinators, and domain-level analytics."
        />
      ) : (
        <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Domain Name</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Members</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {domains.map((d) => {
                const count = members.filter((m) => m.domainId === d.id).length;
                return (
                  <tr key={d.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-navy-900">
                      {d.code || d.id}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{d.name}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{d.description || '—'}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{count}</td>
                    <td className="px-4 py-3">
                      <StatusBadge label={d.status || 'active'} variant="success" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-lg">
            <h2 className="text-base font-semibold text-slate-900">Create IIC Domain</h2>
            <form onSubmit={handleCreate} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Domain Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Technical & Innovation"
                  className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Short Code</label>
                <input
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="TECH"
                  className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-md bg-navy-950 px-4 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                >
                  {saving ? 'Creating...' : 'Create Domain'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
