import { useEffect, useState } from 'react';
import { Network, Shield, Users, ChevronRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { listDomains, listMembers } from '../services/members/memberService';
import { ROLES } from '../constants/roles';
import { IIC_ROSTER } from '../constants/iicRoster';
import { PageHeader } from '../components/common/PageHeader';
import { EmptyState } from '../components/common/EmptyState';
import { StatusBadge } from '../components/common/StatusBadge';

const FALLBACK_DOMAINS = [
  { id: 'startup', code: 'STARTUP', name: 'Startup' },
  { id: 'innovations', code: 'INNOV', name: 'Innovations' },
  { id: 'external-affairs', code: 'EXT', name: 'External Affairs' },
  { id: 'events', code: 'EVENTS', name: 'Events' },
  { id: 'design-social-media', code: 'DESIGN', name: 'Design & Social Media' },
  { id: 'editorial', code: 'EDIT', name: 'Editorial' },
];

const COUNCIL_PHOTOS = {
  '24BME0325': 'https://innovations.vit.ac.in/IIC/1.png', // Devashish Mahale
  '24BCI0212': 'https://innovations.vit.ac.in/IIC/3.png', // Lakshya Mehrotra
  '24BEE0173': 'https://innovations.vit.ac.in/IIC/4.png', // Naman Agarwal
  '24BIT0124': 'https://innovations.vit.ac.in/IIC/2.png', // Shivam Sharma
  '24BME0038': 'https://innovations.vit.ac.in/IIC/6.png', // Raamachandiran
  '25BCE2259': 'https://innovations.vit.ac.in/IIC/7.png', // Yuvraj Singh Jakhar
  '24MID0227': 'https://innovations.vit.ac.in/IIC/8.png', // Kashikaa
  '24BCE0591': 'https://innovations.vit.ac.in/IIC/5.png', // Saswat Balyan
  '24BBS0030': 'https://innovations.vit.ac.in/IIC/9.png', // Avishi Gupta
  '24BBA0112': 'https://innovations.vit.ac.in/IIC/11.png', // Nikhil Samson R
  '24BIT0279': 'https://innovations.vit.ac.in/IIC/10.png', // Apurv Kahalekar
  '25BEC0343': 'https://innovations.vit.ac.in/IIC/12.png', // Sugandha Gupta
  '24BCL0042': 'https://innovations.vit.ac.in/IIC/13.png', // Tanishq Daga
  '24BDE0093': 'https://innovations.vit.ac.in/IIC/14.png', // Satya Dayashankar
  '24BDE0125': 'https://innovations.vit.ac.in/IIC/15.png', // Viswapranesh T A
};

const SECRETARY_PORTFOLIOS = [
  { secretaryRegNo: '24BME0325', domainIds: ['events', 'design-social-media', 'editorial'] },
  { secretaryRegNo: '24BCI0212', domainIds: ['innovations'] },
  { secretaryRegNo: '24BEE0173', domainIds: ['startup'] },
  { secretaryRegNo: '24BIT0124', domainIds: ['external-affairs'] },
];

export function HierarchyPage() {
  const { memberProfile } = useAuth();
  const [members, setMembers] = useState([]);
  const [domains, setDomains] = useState([]);
  const [selectedSecretaryRegNo, setSelectedSecretaryRegNo] = useState('24BME0325');
  const [selectedDomainId, setSelectedDomainId] = useState('events');
  const [loading, setLoading] = useState(true);

  const currentRegNo = (memberProfile?.regNo || '').toUpperCase();
  const isCurrentUser = (m) =>
    Boolean(currentRegNo && (m?.regNo || m?.id || '').toUpperCase() === currentRegNo);

  useEffect(() => {
    if (!memberProfile?.domainId) return;
    const ownerPortfolio = SECRETARY_PORTFOLIOS.find(
      (p) =>
        p.secretaryRegNo === currentRegNo || p.domainIds.includes(memberProfile.domainId)
    );
    if (ownerPortfolio) {
      setSelectedSecretaryRegNo(ownerPortfolio.secretaryRegNo);
      setSelectedDomainId(
        ownerPortfolio.domainIds.includes(memberProfile.domainId)
          ? memberProfile.domainId
          : ownerPortfolio.domainIds[0]
      );
    }
  }, [memberProfile, currentRegNo]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [m, d] = await Promise.all([listMembers(), listDomains()]);
        if (active) {
          if (m.length === 0 && d.length === 0) {
            setDomains(FALLBACK_DOMAINS);
            setMembers(
              Object.entries(IIC_ROSTER).map(([regNo, info]) => ({
                id: regNo,
                regNo,
                ...info,
              }))
            );
          } else {
            setMembers(m);
            setDomains(d);
          }
        }
      } catch {
        if (active) {
          setDomains(FALLBACK_DOMAINS);
          setMembers(
            Object.entries(IIC_ROSTER).map(([regNo, info]) => ({
              id: regNo,
              regNo,
              ...info,
            }))
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const activePortfolioIndex = SECRETARY_PORTFOLIOS.findIndex(
    (p) => p.secretaryRegNo === selectedSecretaryRegNo
  );
  const activePortfolio = activePortfolioIndex >= 0 ? SECRETARY_PORTFOLIOS[activePortfolioIndex] : null;
  const activeDomainIndex = activePortfolio
    ? Math.max(0, activePortfolio.domainIds.indexOf(selectedDomainId))
    : 0;
  const activeDomain = domains.find((d) => d.id === selectedDomainId);
  const activeDomainMembers = members.filter(
    (m) => m.domainId === selectedDomainId && m.role !== ROLES.DOMAIN_HEAD
  );

  const handleSelectSecretary = (portfolio) => {
    setSelectedSecretaryRegNo(portfolio.secretaryRegNo);
    setSelectedDomainId(portfolio.domainIds[0] || null);
  };

  return (
    <div>
      <PageHeader
        title="Organisational Hierarchy"
        subtitle="Horizontal reporting tree: Secretaries → Domain Heads → Members."
      />

      {loading ? (
        <div className="h-64 animate-pulse rounded-md border border-slate-200 bg-white" />
      ) : members.length === 0 && domains.length === 0 ? (
        <EmptyState
          icon={Network}
          title="Hierarchy not yet populated"
          description="Add IIC domains and members to view the organisational reporting structure."
        />
      ) : (
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
          {/* Column 1: Secretaries */}
          <div className="w-full space-y-3 lg:w-[30%]">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Shield className="h-3.5 w-3.5 text-navy-800" />
              1. Secretaries
            </div>
            {SECRETARY_PORTFOLIOS.map((portfolio) => {
              const secretary = members.find(
                (m) => m.regNo === portfolio.secretaryRegNo || m.id === portfolio.secretaryRegNo
              );
              const isSelected = selectedSecretaryRegNo === portfolio.secretaryRegNo;
              return (
                <button
                  key={portfolio.secretaryRegNo}
                  type="button"
                  onClick={() => handleSelectSecretary(portfolio)}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg border p-3 text-left transition-all ${
                    isSelected
                      ? 'border-navy-700 bg-navy-950/5 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {COUNCIL_PHOTOS[portfolio.secretaryRegNo] && (
                      <img
                        src={COUNCIL_PHOTOS[portfolio.secretaryRegNo]}
                        alt={secretary?.name || 'Secretary'}
                        className="h-16 w-14 shrink-0 rounded border border-slate-200 object-cover object-top"
                        loading="lazy"
                      />
                    )}
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        <span className={isCurrentUser(secretary) ? 'rounded bg-yellow-200 px-1.5 py-0.5 text-slate-950' : ''}>
                          {secretary?.name || 'Unassigned'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600">{secretary?.designation || ''}</div>
                    </div>
                  </div>
                  <ChevronRight
                    className={`h-4 w-4 shrink-0 ${
                      isSelected ? 'text-navy-700' : 'text-slate-400'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Dynamic Curved Arrow: Selected Secretary -> Selected Domain Head */}
          <div className="hidden shrink-0 items-start justify-center pt-6 lg:flex">
            {(() => {
              const startY = 48 + Math.max(0, activePortfolioIndex) * 96;
              const endY = 48 + (selectedSecretaryRegNo === '24BME0325' ? activeDomainIndex * 150 : 0);
              const svgHeight = Math.max(startY, endY) + 30;
              return (
                <svg width="48" height={svgHeight} viewBox={`0 0 48 ${svgHeight}`} fill="none" className="text-slate-400">
                  <path
                    d={`M 0 ${startY} H 22 V ${endY} H 41`}
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={`M 36 ${endY - 5} L 42 ${endY} L 36 ${endY + 5}`}
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              );
            })()}
          </div>

          {/* Column 2: Domain Heads */}
          <div className="w-full space-y-3 lg:w-[33%]">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              2. Domain Heads
            </div>
            {activePortfolio?.domainIds.map((dId) => {
              const domain = domains.find((d) => d.id === dId);
              if (!domain) return null;
              const domainMembers = members.filter((m) => m.domainId === domain.id);
              const heads = domainMembers.filter((m) => m.role === ROLES.DOMAIN_HEAD);
              const isSelected = selectedDomainId === domain.id;

              return (
                <button
                  key={domain.id}
                  type="button"
                  onClick={() => setSelectedDomainId(domain.id)}
                  className={`flex w-full flex-col rounded-lg border p-3.5 text-left transition-all ${
                    isSelected
                      ? 'border-navy-700 bg-navy-950/5 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-semibold text-slate-900">{domain.name}</span>
                    <div className="flex items-center gap-1.5">
                      <StatusBadge label={domain.code || 'DOMAIN'} variant="navy" />
                      <ChevronRight
                        className={`h-4 w-4 ${isSelected ? 'text-navy-700' : 'text-slate-400'}`}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    {heads.map((h) => (
                      <div key={h.id} className="flex items-center gap-2.5">
                        {COUNCIL_PHOTOS[h.regNo || h.id] && (
                          <img
                            src={COUNCIL_PHOTOS[h.regNo || h.id]}
                            alt={h.name}
                            className="h-12 w-10 shrink-0 rounded border border-slate-200 object-cover object-top"
                            loading="lazy"
                          />
                        )}
                        <div>
                          <div className="text-xs font-semibold text-slate-900">
                            <span className={isCurrentUser(h) ? 'rounded bg-yellow-200 px-1.5 py-0.5 text-slate-950' : ''}>
                              {h.name}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500">{h.designation}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Curved Arrow: Domain Heads -> Members */}
          <div
            className="hidden shrink-0 items-center justify-center transition-all duration-300 lg:flex"
            style={{ paddingTop: `${48 + activeDomainIndex * 150}px` }}
          >
            <svg width="44" height="28" viewBox="0 0 44 28" fill="none" className="text-slate-600">
              <path
                d="M3 23 Q 18 8, 39 9"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M33 4 L 40 9 L 34 15"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          {/* Column 3: Members under selected Domain Head */}
          <div className="w-full flex-1 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" />
                3. Members ({activeDomainMembers.length})
              </span>
              {activeDomain && <span className="text-navy-700">{activeDomain.name}</span>}
            </div>
            <div className="max-h-[540px] overflow-y-auto rounded-lg border border-slate-200 bg-white p-3">
              {activeDomainMembers.length === 0 ? (
                <p className="text-xs text-slate-500">Select a domain to view its members.</p>
              ) : (
                <ul className="divide-y divide-slate-100 text-xs">
                  {activeDomainMembers.map((m, idx) => (
                    <li
                      key={m.id}
                      className={`flex items-center justify-between px-2 py-2 ${
                        isCurrentUser(m) ? 'rounded bg-yellow-200 font-semibold text-slate-950' : ''
                      }`}
                    >
                      <span className="font-medium">{m.name}</span>
                      <span className="text-[11px] text-slate-500">#{idx + 1}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
