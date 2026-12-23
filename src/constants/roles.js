export const ROLES = {
  SYSTEM_ADMIN: 'system_admin',
  SECRETARY: 'secretary',
  DOMAIN_HEAD: 'domain_head',
  COORDINATOR: 'coordinator',
  MEMBER: 'member',
};

export const ROLE_LABELS = {
  [ROLES.SYSTEM_ADMIN]: 'System Administrator',
  [ROLES.SECRETARY]: 'Secretary',
  [ROLES.DOMAIN_HEAD]: 'Domain Head',
  [ROLES.COORDINATOR]: 'Coordinator',
  [ROLES.MEMBER]: 'Member',
};

export const ROLE_DESCRIPTIONS = {
  [ROLES.SYSTEM_ADMIN]:
    'Manages user access, role assignments, domain configuration, integration settings, sync settings, and audit logs.',
  [ROLES.SECRETARY]:
    'Organisation-wide leadership access across all IIC domains, members, events, attendance, OD insights, and analytics.',
  [ROLES.DOMAIN_HEAD]:
    'Manages and monitors their assigned IIC domain, its coordinators, members, participation, and domain reports.',
  [ROLES.COORDINATOR]:
    'Reviews permitted members, assigned events, and relevant attendance and OD insights.',
  [ROLES.MEMBER]:
    'Personal dashboard for profile, assigned domain, position, event participation, attendance, and OD status.',
};

export const MEMBERSHIP_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  ALUMNI: 'alumni',
  PENDING: 'pending',
};

export function isLeadershipRole(role) {
  return [ROLES.SYSTEM_ADMIN, ROLES.SECRETARY, ROLES.DOMAIN_HEAD].includes(role);
}

export function canManageMembers(role) {
  return [ROLES.SYSTEM_ADMIN, ROLES.SECRETARY, ROLES.DOMAIN_HEAD].includes(role);
}

export function canExportReports(role) {
  return [ROLES.SYSTEM_ADMIN, ROLES.SECRETARY, ROLES.DOMAIN_HEAD, ROLES.COORDINATOR].includes(role);
}

export function canAccessAdminSettings(role) {
  return [ROLES.SYSTEM_ADMIN, ROLES.SECRETARY].includes(role);
}
