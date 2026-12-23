import { useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ROLES } from '../constants/roles';
import { listMembers } from '../services/members/memberService';
import {
  listAttendanceSummaries,
  listOdSummaries,
} from '../services/integrations/integrationService';
import { PageHeader } from '../components/common/PageHeader';
import { downloadCsv } from '../utils/formatters';

export function ReportsPage() {
  const { role, domainId } = useAuth();
  const [exporting, setExporting] = useState(null);

  const handleExportMembers = async () => {
    setExporting('members');
    try {
      const scopedDomain = role === ROLES.DOMAIN_HEAD ? domainId : null;
      const members = await listMembers({ domainId: scopedDomain });
      downloadCsv(
        'iic-oneview-members.csv',
        ['RegNo', 'Name', 'Email', 'Department', 'DomainId', 'Designation', 'Role', 'Status'],
        members.map((m) => [
          m.regNo || '',
          m.name || '',
          m.email || '',
          m.department || '',
          m.domainId || '',
          m.designation || '',
          m.role || '',
          m.status || '',
        ])
      );
    } finally {
      setExporting(null);
    }
  };

  const handleExportAttendance = async () => {
    setExporting('attendance');
    try {
      const records = await listAttendanceSummaries();
      downloadCsv(
        'iic-oneview-attendance.csv',
        ['RegNo', 'EventId', 'EventName', 'AttendanceStatus'],
        records.map((r) => [
          r.regNo || '',
          r.eventId || '',
          r.eventName || '',
          r.attendanceStatus || '',
        ])
      );
    } finally {
      setExporting(null);
    }
  };

  const handleExportOd = async () => {
    setExporting('od');
    try {
      const records = await listOdSummaries();
      downloadCsv(
        'iic-oneview-od-summary.csv',
        ['RegNo', 'EventId', 'EventName', 'OdStatus'],
        records.map((r) => [r.regNo || '', r.eventId || '', r.eventName || '', r.odStatus || ''])
      );
    } finally {
      setExporting(null);
    }
  };

  const reports = [
    {
      id: 'members',
      title: 'IIC Member Directory Export',
      description: 'Exports permitted member records including registration number, domain, and role.',
      onExport: handleExportMembers,
    },
    {
      id: 'attendance',
      title: 'Attendance Summary Export',
      description: 'Exports synchronised event attendance records from Smart Attendance.',
      onExport: handleExportAttendance,
    },
    {
      id: 'od',
      title: 'OD Processing Summary Export',
      description: 'Exports synchronised OD status records from OD Tracking System.',
      onExport: handleExportOd,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Reports"
        subtitle="Generate CSV exports scoped to your organisational permissions."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {reports.map((rep) => (
          <div
            key={rep.id}
            className="flex flex-col justify-between rounded-md border border-slate-200 bg-white p-5"
          >
            <div>
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded bg-slate-100 text-navy-900">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900">{rep.title}</h3>
              <p className="mt-1 text-xs text-slate-600">{rep.description}</p>
            </div>
            <button
              type="button"
              onClick={rep.onExport}
              disabled={exporting === rep.id}
              className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-md bg-navy-950 px-3 py-2 text-xs font-medium text-white hover:bg-navy-900 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              {exporting === rep.id ? 'Exporting...' : 'Export CSV'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
