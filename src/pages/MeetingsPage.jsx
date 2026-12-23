import { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  Plus,
  Search,
  Eye,
  Download,
  Trash2,
  ArrowLeft,
  Upload,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ROLES, ROLE_LABELS } from '../constants/roles';
import { listDomains } from '../services/members/memberService';
import {
  listMeetings,
  publishMeeting,
  getMeetingDocumentUrl,
  deleteMeeting,
  validateMeetingFile,
} from '../services/meetings/meetingService';
import { PageHeader } from '../components/common/PageHeader';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { formatDate } from '../utils/formatters';

const FALLBACK_DOMAINS = [
  { id: 'startup', name: 'Startup' },
  { id: 'innovations', name: 'Innovations' },
  { id: 'external-affairs', name: 'External Affairs' },
  { id: 'events', name: 'Events' },
  { id: 'design-social-media', name: 'Design & Social Media' },
  { id: 'editorial', name: 'Editorial' },
];

const INITIAL_MEETINGS = [
  {
    id: 'innovation-week-2027-progress-report',
    meetingName: 'Innovation Week 2027 progress report',
    meetingDate: '2026-12-14',
    description:
      'Preparation progress for Game Jam 2.0, InnoHack 3.0, and the AI Automation Workshop (Yuvraj Singh, Sakcham Pasari, Akshit Lall, Harshit Gupta, Vaibhav Behl).',
    visibility: 'domain',
    domainId: 'innovations',
    documentName: 'Innovation_Week_2027_Progress_Report.pdf',
    documentType: 'application/pdf',
    publisherName: 'Yuvraj Singh Jakhar',
    publisherRole: 'Software Innovation Head',
    inlineReport: [
      {
        heading: 'Summary',
        body: 'Two events and one workshop are in preparation for Innovation Week 2027, run by IIC, VIT-IST. Game Jam 2.0 has an event plan and live website; InnoHack 3.0 has its homepage built (15–16 March, Anna Auditorium & CS Hall); AI Automation Workshop has a 22-slide build guide and presenter script.',
      },
      {
        heading: 'Game Jam 2.0',
        body: 'Two-day game development event (~100 participants, 20 teams of 5, 8:00 AM–6:00 PM). Scored out of 100 (Gameplay 30, Creativity 30, Polish 15, Technical 15, Completeness 10).',
      },
      {
        heading: 'InnoHack 3.0',
        body: 'Two-day hardware & software hybrid innovation sprint (15–16 March, post-CAT 2, Anna Auditorium & CS Hall, 8:00 AM–8:00 PM).',
      },
      {
        heading: 'AI Automation Workshop',
        body: 'Hands-on n8n workshop: AI hello bot, Smart form alerts, AI email sorter, AI agent with tools, and Team challenge (40 pts working live, 30 pts campus problem, 20 pts AI use, 10 pts demo).',
      },
      {
        heading: 'Next Steps',
        body: 'Confirm dates/venues for Game Jam 2.0 and workshop; invite guest & judges; align opening times on Game Jam website; settle prizes and open registration.',
      },
    ],
  },
];

export function MeetingsPage() {
  const { user, memberProfile, role, domainId } = useAuth();
  const canPublish = [ROLES.SYSTEM_ADMIN, ROLES.SECRETARY, ROLES.DOMAIN_HEAD].includes(role);
  const isSecretaryOrAdmin = [ROLES.SYSTEM_ADMIN, ROLES.SECRETARY].includes(role);

  const [meetings, setMeetings] = useState([]);
  const [domains, setDomains] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('all_filter');
  const [domainFilter, setDomainFilter] = useState('all');

  // Create Meeting Modal
  const [showModal, setShowModal] = useState(false);
  const [meetingName, setMeetingName] = useState('');
  const [meetingDate, setMeetingDate] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState(isSecretaryOrAdmin ? 'all' : 'domain');
  const [selectedDomain, setSelectedDomain] = useState(domainId || '');
  const [file, setFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [publishing, setPublishing] = useState(false);

  // Document Reader
  const [readingMeeting, setReadingMeeting] = useState(null);
  const [readingUrl, setReadingUrl] = useState(null);
  const [loadingDoc, setLoadingDoc] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [m, d] = await Promise.all([
        listMeetings().catch(() => []),
        listDomains().catch(() => []),
      ]);
      setMeetings(m.length > 0 ? m : INITIAL_MEETINGS);
      setDomains(d.length > 0 ? d : FALLBACK_DOMAINS);
    } catch (err) {
      setError(err.message || 'Failed to load meetings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const domainMap = useMemo(() => {
    const map = {};
    domains.forEach((d) => {
      map[d.id] = d.name;
    });
    return map;
  }, [domains]);

  const visibleMeetings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return meetings.filter((m) => {
      // Enforce role visibility on client as well
      if (!isSecretaryOrAdmin) {
        if (m.visibility === 'domain' && m.domainId !== domainId) return false;
      }
      if (visibilityFilter !== 'all_filter' && m.visibility !== visibilityFilter) return false;
      if (domainFilter !== 'all' && m.domainId !== domainFilter) return false;
      if (q && !(m.meetingName || '').toLowerCase().includes(q)) return false;
      return true;
    });
  }, [meetings, isSecretaryOrAdmin, domainId, visibilityFilter, domainFilter, search]);

  const handlePublish = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const fileErr = validateMeetingFile(file);
    if (fileErr) {
      setError(fileErr);
      return;
    }

    const effectiveVisibility = isSecretaryOrAdmin ? visibility : 'domain';
    const effectiveDomain =
      effectiveVisibility === 'domain'
        ? isSecretaryOrAdmin
          ? selectedDomain
          : domainId
        : null;

    if (effectiveVisibility === 'domain' && !effectiveDomain) {
      setError('Please select a target domain.');
      return;
    }

    setPublishing(true);
    setUploadProgress(0);
    try {
      await publishMeeting({
        meetingName,
        meetingDate,
        description,
        visibility: effectiveVisibility,
        domainId: effectiveDomain,
        file,
        publisher: {
          uid: user?.uid || '',
          name: memberProfile?.name || user?.email || 'Publisher',
          roleLabel: ROLE_LABELS[role] || role,
        },
        onProgress: setUploadProgress,
      });

      setShowModal(false);
      setMeetingName('');
      setMeetingDate('');
      setDescription('');
      setFile(null);
      setUploadProgress(0);
      setSuccessMsg('Meeting document published successfully.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to publish meeting document.');
    } finally {
      setPublishing(false);
    }
  };

  const handleViewDocument = async (meeting) => {
    setReadingMeeting(meeting);
    setReadingUrl(null);
    if (meeting.inlineReport) {
      setLoadingDoc(false);
      return;
    }
    setLoadingDoc(true);
    setError(null);
    try {
      const url = await getMeetingDocumentUrl(meeting.documentPath);
      setReadingUrl(url);
    } catch (err) {
      setError(err.message || 'Unable to load document.');
    } finally {
      setLoadingDoc(false);
    }
  };

  const handleDelete = async (meeting) => {
    if (!window.confirm(`Delete "${meeting.meetingName}"?`)) return;
    try {
      await deleteMeeting(meeting.id, meeting.documentPath);
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to delete meeting.');
    }
  };

  const getFormatLabel = (meeting) => {
    const name = (meeting.documentName || '').toLowerCase();
    if (name.endsWith('.pdf') || meeting.documentType === 'application/pdf') return 'PDF';
    if (name.endsWith('.docx')) return 'DOCX';
    if (name.endsWith('.doc')) return 'DOC';
    return 'DOC';
  };

  if (readingMeeting) {
    const isPdf = getFormatLabel(readingMeeting) === 'PDF';
    return (
      <div>
        <div className="mb-3">
          <button
            type="button"
            onClick={() => {
              setReadingMeeting(null);
              setReadingUrl(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Meeting Reports
          </button>
        </div>

        <PageHeader
          breadcrumb={`Meeting Document • ${getFormatLabel(readingMeeting)}`}
          title={readingMeeting.meetingName}
          subtitle={`${formatDate(readingMeeting.meetingDate)} • Published by ${readingMeeting.publisherName} (${readingMeeting.publisherRole})`}
          actions={
            readingUrl && (
              <a
                href={readingUrl}
                target="_blank"
                rel="noopener noreferrer"
                download={readingMeeting.documentName}
                className="inline-flex items-center gap-1.5 rounded-md bg-navy-950 px-3 py-1.5 text-xs font-medium text-white hover:bg-navy-900"
              >
                <Download className="h-3.5 w-3.5" />
                Download {getFormatLabel(readingMeeting)}
              </a>
            )
          }
        />

        {loadingDoc ? (
          <div className="h-96 animate-pulse rounded-md border border-slate-200 bg-white" />
        ) : readingMeeting.inlineReport ? (
          <div className="space-y-4 rounded-md border border-slate-200 bg-white p-6">
            {readingMeeting.inlineReport.map((sec) => (
              <div key={sec.heading} className="border-b border-slate-100 pb-3 last:border-b-0 last:pb-0">
                <h3 className="text-sm font-semibold text-slate-900">{sec.heading}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-700">{sec.body}</p>
              </div>
            ))}
          </div>
        ) : !readingUrl ? (
          <EmptyState
            icon={FileText}
            title="Document unavailable"
            description="Could not retrieve the document URL from Firebase Storage."
          />
        ) : isPdf ? (
          <div className="overflow-hidden rounded-md border border-slate-200 bg-white">
            <iframe
              src={readingUrl}
              title={readingMeeting.meetingName}
              className="h-[75vh] w-full"
            />
          </div>
        ) : (
          <div className="rounded-md border border-slate-200 bg-white p-8 text-center">
            <FileText className="mx-auto mb-3 h-10 w-10 text-slate-400" />
            <h3 className="text-sm font-semibold text-slate-900">
              Word Document ({readingMeeting.documentName})
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Word documents cannot be rendered in the built-in PDF viewer. Use the button below to
              open or download the file.
            </p>
            <a
              href={readingUrl}
              target="_blank"
              rel="noopener noreferrer"
              download={readingMeeting.documentName}
              className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-navy-950 px-4 py-2 text-xs font-medium text-white hover:bg-navy-900"
            >
              <Download className="h-3.5 w-3.5" />
              Open / Download Document
            </a>
          </div>
        )}

        {readingMeeting.description && (
          <div className="mt-4 rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-700">
            <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Summary
            </div>
            {readingMeeting.description}
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Meeting Reports"
        subtitle="Official centralised repository for IIC meeting reports and documents."
        actions={
          canPublish && (
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-navy-950 px-3 py-2 text-xs font-medium text-white hover:bg-navy-900"
            >
              <Plus className="h-4 w-4" />
              Create Meeting
            </button>
          )
        }
      />

      {error && (
        <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">
          {successMsg}
        </div>
      )}

      <div className="mb-4 flex flex-col gap-3 rounded-md border border-slate-200 bg-white p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by meeting name..."
            className="w-full rounded-md border border-slate-300 py-1.5 pl-9 pr-3 text-sm focus:border-navy-700 focus:outline-none"
          />
        </div>
        <select
          value={visibilityFilter}
          onChange={(e) => setVisibilityFilter(e.target.value)}
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700"
        >
          <option value="all_filter">All Visibility</option>
          <option value="all">All IIC Members</option>
          <option value="domain">Specific Domain</option>
        </select>
        {isSecretaryOrAdmin && (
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
      ) : visibleMeetings.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No meeting documents have been published yet."
          description="Published Minutes of Meetings (MoM) and reports accessible to you will appear here."
        />
      ) : (
        <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Meeting Name</th>
                <th className="px-4 py-3">Meeting Date</th>
                <th className="px-4 py-3">Publisher</th>
                <th className="px-4 py-3">Visibility</th>
                <th className="px-4 py-3">Format</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {visibleMeetings.map((m) => {
                const canDelete =
                  isSecretaryOrAdmin ||
                  (role === ROLES.DOMAIN_HEAD && m.uploadedBy === user?.uid);
                return (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{m.meetingName}</div>
                      {m.description && (
                        <div className="max-w-xs truncate text-xs text-slate-500">
                          {m.description}
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                      {formatDate(m.meetingDate)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-900">{m.publisherName}</div>
                      <div className="text-xs text-slate-500">{m.publisherRole}</div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={
                          m.visibility === 'all'
                            ? 'All IIC'
                            : domainMap[m.domainId] || m.domainId || 'Domain'
                        }
                        variant={m.visibility === 'all' ? 'navy' : 'info'}
                      />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {getFormatLabel(m)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleViewDocument(m)}
                          className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View Document
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDelete(m)}
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Delete meeting"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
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
          <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-lg">
            <h2 className="text-base font-semibold text-slate-900">Create &amp; Publish Meeting</h2>
            <form onSubmit={handlePublish} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Meeting Name *
                </label>
                <input
                  required
                  value={meetingName}
                  onChange={(e) => setMeetingName(e.target.value)}
                  placeholder="IIC Monthly Review Meeting"
                  className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Meeting Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={meetingDate}
                    onChange={(e) => setMeetingDate(e.target.value)}
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Visibility *
                  </label>
                  <select
                    value={isSecretaryOrAdmin ? visibility : 'domain'}
                    disabled={!isSecretaryOrAdmin}
                    onChange={(e) => setVisibility(e.target.value)}
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm disabled:bg-slate-100"
                  >
                    {isSecretaryOrAdmin && <option value="all">All IIC Members</option>}
                    <option value="domain">Specific Domain</option>
                  </select>
                </div>
              </div>

              {(visibility === 'domain' || !isSecretaryOrAdmin) && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Select Domain *
                  </label>
                  <select
                    required
                    value={isSecretaryOrAdmin ? selectedDomain : domainId || ''}
                    disabled={!isSecretaryOrAdmin}
                    onChange={(e) => setSelectedDomain(e.target.value)}
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm disabled:bg-slate-100"
                  >
                    <option value="">Select a domain</option>
                    {domains.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Description / Summary
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Key agenda items and decisions..."
                  className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Upload Meeting Document (.pdf, .doc, .docx) *
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-xs text-slate-600 hover:bg-slate-100">
                  <Upload className="h-4 w-4 text-slate-500" />
                  <span>{file ? file.name : 'Choose PDF or Word document (max 15 MB)'}</span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
              </div>

              {publishing && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-600">
                    <span>Uploading document...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded bg-slate-200">
                    <div
                      className="h-full bg-navy-950 transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={publishing}
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={publishing}
                  className="rounded-md bg-navy-950 px-4 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                >
                  {publishing ? 'Publishing...' : 'Publish Meeting'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
