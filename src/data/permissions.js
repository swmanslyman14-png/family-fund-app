/**
 * Permissions matrix strictly grounded in Phase 1 / PDF Tables 2.1, 2.2, §2.7, and DR-06.
 * Supports dynamic per-user capability overrides configured by Leader (FR-19).
 */

export const ROLES = {
  LEADER: 'leader',
  TREASURER: 'treasurer',
  FUND_MEMBER: 'fund_member',
  FAMILY_MEMBER: 'family_member',
};

export const DEFAULT_USER_PERMISSIONS = {
  leader: {
    manage_members: false, // Supervisory view per Table 2.2; FR-02 assigned to Fund Members
    manage_kinship: false,
    manage_exemptions: false,
    record_payments: false,
    manage_projects: true, // FR-06
    manage_finance: false, // Supervisory view; FR-09..12 assigned to Treasurer
  },
  treasurer: {
    manage_members: true, // Inherited from Fund Member per Table 2.1 ("نوع خاص من أفراد الصندوق")
    manage_kinship: true,
    manage_exemptions: true,
    record_payments: true,
    manage_projects: true, // FR-06
    manage_finance: true, // FR-09..12
  },
  fund_member: {
    manage_members: true, // FR-02
    manage_kinship: true, // FR-03
    manage_exemptions: true, // FR-04
    record_payments: true, // FR-07, FR-08
    manage_projects: false,
    manage_finance: false,
  },
  family_member: {
    manage_members: false,
    manage_kinship: false,
    manage_exemptions: false,
    record_payments: false,
    manage_projects: false,
    manage_finance: false,
  },
};

export function hasCapability(user, capability) {
  if (!user) return false;
  const role = user.role;
  const custom = user.permissions || DEFAULT_USER_PERMISSIONS[role] || {};

  switch (capability) {
    case 'view_family_tree':
      return true; // All 4 roles (§2.7, FR-03, FR-18)
    case 'view_personal_portal':
    case 'view_notifications':
      return true; // Family Member direct (FR-16/17); committee roles also belong to family
    case 'view_dashboard':
    case 'view_reports':
    case 'view_ai':
      return role === ROLES.LEADER || role === ROLES.TREASURER; // FR-13, FR-14, FR-15, DR-06
    case 'manage_governance':
      return role === ROLES.LEADER; // FR-19
    case 'view_members_directory':
      return role === ROLES.LEADER || role === ROLES.TREASURER || role === ROLES.FUND_MEMBER;
    case 'view_projects_page':
      return role === ROLES.LEADER || role === ROLES.TREASURER;
    case 'view_payments_page':
      return role === ROLES.LEADER || role === ROLES.TREASURER || role === ROLES.FUND_MEMBER;
    case 'view_finance_page':
    case 'view_subfunds_page':
      return role === ROLES.LEADER || role === ROLES.TREASURER;
    case 'confirm_transfers':
      return role === ROLES.TREASURER || role === ROLES.LEADER;
    default:
      return Boolean(custom[capability]);
  }
}

export function getDefaultRouteForRole(role) {
  if (role === ROLES.LEADER || role === ROLES.TREASURER) return '/dashboard';
  if (role === ROLES.FUND_MEMBER) return '/payments';
  return '/my-portal';
}
