/**
 * accessControl.js — Single source of truth for permission-driven access control.
 *
 * All permissions resolve against the live permissions returned by GET /auth/me
 * (sourced from team_role_permissions table) without hardcoded role bypasses.
 * Admins retain protection only for essential anti-lockout capabilities
 * (edit_roles_permissions, billing_security_settings, invite_members).
 */

export const ADMIN_ROLE = 'ADMIN';

export const PROTECTED_ADMIN_PERMISSIONS = [
  'edit_roles_permissions',
  'billing_security_settings',
  'invite_members',
];

export const DEFAULT_PERMISSIONS = {
  create_tickets: { ADMIN: 'Not allowed', AGENT: 'Not allowed', CUSTOMER: 'Allowed' },
  view_tickets: { ADMIN: 'All tickets', AGENT: 'Assigned tickets', CUSTOMER: 'Own tickets' },
  reply_tickets: { ADMIN: 'All tickets', AGENT: 'Assigned tickets', CUSTOMER: 'Own tickets' },
  internal_notes: { ADMIN: 'Allowed', AGENT: 'Allowed', CUSTOMER: 'Not allowed' },
  update_status: { ADMIN: 'All tickets', AGENT: 'Assigned tickets', CUSTOMER: 'Not allowed' },
  assign_reassign_tickets: { ADMIN: 'Allowed', AGENT: 'Not allowed', CUSTOMER: 'Not allowed' },
  ticket_history: { ADMIN: 'All tickets', AGENT: 'Assigned tickets', CUSTOMER: 'Not allowed' },
  ai_tools: { ADMIN: 'All tickets', AGENT: 'Assigned tickets', CUSTOMER: 'Not allowed' },
  publish_kb: { ADMIN: 'Publish & edit', AGENT: 'Publish & edit', CUSTOMER: 'View only' },
  view_reports: { ADMIN: 'Workspace', AGENT: 'Own performance', CUSTOMER: 'Not allowed' },
  invite_members: { ADMIN: 'Allowed', AGENT: 'Not allowed', CUSTOMER: 'Not allowed' },
  edit_roles_permissions: { ADMIN: 'Allowed', AGENT: 'View only', CUSTOMER: 'Not allowed' },
  billing_security_settings: { ADMIN: 'Allowed', AGENT: 'Not allowed', CUSTOMER: 'Not allowed' },
};

export const FEATURES = {
  dashboard: { label: 'the dashboard', permission: 'view_tickets' },
  tickets: { label: 'tickets', permission: 'view_tickets' },
  'ticket-create': { label: 'ticket creation', permission: 'create_tickets' },
  'ai-assistant': { label: 'the AI assistant', permission: 'ai_tools' },
  'knowledge-base': { label: 'the knowledge base', permission: 'publish_kb' },
  'kb-editor': { label: 'knowledge base editing', permission: 'publish_kb' },
  'kb-publish': { label: 'publishing knowledge base articles', permission: 'publish_kb' },
  reports: { label: 'reports & analytics', permission: 'view_reports' },
  team: { label: 'team management', permission: 'invite_members' },
  'team-members': { label: 'team members', permission: 'invite_members' },
  'team-invite': { label: 'member invitations', permission: 'invite_members' },
  'team-performance': { label: 'team performance', permission: 'view_reports' },
  'team-roles': { label: 'roles & permissions', permission: 'edit_roles_permissions' },
  settings: { label: 'workspace settings', permission: 'billing_security_settings' },
  'workspace-settings': { label: 'workspace settings', permission: 'billing_security_settings' },
};

/**
 * Extract role, permissions map, and scopes map from user object or role string.
 */
export function extractUserMeta(userOrRole) {
  if (!userOrRole) return { role: '', permissions: null, scopes: null };
  if (typeof userOrRole === 'string') {
    return { role: userOrRole.toUpperCase(), permissions: null, scopes: null };
  }
  return {
    role: String(userOrRole.role || '').toUpperCase(),
    permissions: userOrRole.permissions || null,
    scopes: userOrRole.permission_scopes || null,
  };
}

const PERMISSION_ALIASES = {
  ticket_creation: 'create_tickets',
  'ticket-create': 'create_tickets',
  ticket_visibility: 'view_tickets',
  tickets: 'view_tickets',
  ticket_replies: 'reply_tickets',
  status_updates: 'update_status',
  ticket_assignment: 'assign_reassign_tickets',
  'ai-assistant': 'ai_tools',
  knowledge_base: 'publish_kb',
  'knowledge-base': 'publish_kb',
  'kb-editor': 'publish_kb',
  'kb-publish': 'publish_kb',
  reports_analytics: 'view_reports',
  reports: 'view_reports',
  'team-performance': 'view_reports',
  member_management: 'invite_members',
  'team-members': 'invite_members',
  'team-invite': 'invite_members',
  roles_permissions: 'edit_roles_permissions',
  'team-roles': 'edit_roles_permissions',
  'roles-edit': 'edit_roles_permissions',
  workspace_settings: 'billing_security_settings',
  'workspace-settings': 'billing_security_settings',
  'settings-workspace': 'billing_security_settings',
};

/**
 * Normalize feature/permission aliases to canonical matrix permission IDs.
 */
export function normalizePermissionId(permissionId) {
  const key = String(permissionId || '').toLowerCase();
  return PERMISSION_ALIASES[key] || key;
}

/**
 * Get raw permission value from the matrix.
 */
export function getRawPermissionValue(userOrRole, permissionId) {
  const id = normalizePermissionId(permissionId);
  const { role, permissions } = extractUserMeta(userOrRole);
  if (role === ADMIN_ROLE && PROTECTED_ADMIN_PERMISSIONS.includes(id)) {
    return 'Allowed';
  }
  if (permissions && permissions[id] !== undefined) {
    return permissions[id];
  }
  return DEFAULT_PERMISSIONS[id]?.[role] ?? 'Not allowed';
}

/**
 * Get permission scope ('ALL', 'ASSIGNED', 'OWN', 'NONE', 'FULL', 'DRAFT', 'WORKSPACE', 'EDIT', 'VIEW').
 */
export function getPermissionScope(userOrRole, permissionId) {
  const id = normalizePermissionId(permissionId);
  const { role, scopes } = extractUserMeta(userOrRole);
  if (role === ADMIN_ROLE && PROTECTED_ADMIN_PERMISSIONS.includes(id)) {
    if (id === 'edit_roles_permissions') return 'EDIT';
    return 'ALL';
  }
  if (scopes && scopes[id]) return scopes[id];

  const val = getRawPermissionValue(userOrRole, id);
  if (!val || val === 'Not allowed') return 'NONE';
  if (val === 'All tickets') return 'ALL';
  if (val === 'Assigned tickets') return 'ASSIGNED';
  if (val === 'Own tickets') return 'OWN';
  if (val === 'Publish & edit') return 'FULL';
  if (val === 'Draft only') return 'DRAFT';
  if (val === 'View only') return 'VIEW';
  if (val === 'Workspace') return 'WORKSPACE';
  if (val === 'Own performance') return 'OWN';
  if (val === 'Allowed') return 'EDIT';
  return 'NONE';
}

/**
 * Check whether a user or role has a specific raw permission value.
 */
export function hasPermission(userOrRole, permissionId, expectedValue = 'Allowed') {
  const val = getRawPermissionValue(userOrRole, permissionId);
  if (expectedValue === 'Allowed') {
    return val === 'Allowed' || val === 'Publish & edit' || val === 'Workspace' || val === 'All tickets';
  }
  return val === expectedValue;
}

/**
 * Convenience helper: whether user may create tickets based strictly on the matrix.
 */
export function canCreateTickets(userOrRole) {
  return can(userOrRole, 'ticket_creation');
}

/**
 * Central permission check function: can(userOrRole, permissionOrFeature, scopeOrLevel)
 */
export function can(userOrRole, permissionOrFeature, requiredScope = null) {
  const { role, permissions } = extractUserMeta(userOrRole);
  if (!role && !permissions) return false;

  const key = String(permissionOrFeature || '').toLowerCase();

  switch (key) {
    case 'ticket_creation':
    case 'ticket-create':
    case 'create_tickets':
      return getRawPermissionValue(userOrRole, 'create_tickets') === 'Allowed';

    case 'ticket_visibility':
    case 'tickets':
    case 'view_tickets': {
      const scope = getPermissionScope(userOrRole, 'view_tickets');
      if (scope === 'NONE') return false;
      if (requiredScope) return scope === requiredScope;
      return true;
    }

    case 'ticket_replies':
    case 'reply_tickets': {
      const scope = getPermissionScope(userOrRole, 'reply_tickets');
      if (scope === 'NONE') return false;
      if (requiredScope) return scope === requiredScope;
      return true;
    }

    case 'internal_notes':
      return (
        role !== 'CUSTOMER' &&
        getRawPermissionValue(userOrRole, 'internal_notes') === 'Allowed'
      );

    case 'status_updates':
    case 'update_status': {
      const scope = getPermissionScope(userOrRole, 'update_status');
      if (scope === 'NONE') return false;
      if (requiredScope) return scope === requiredScope;
      return true;
    }

    case 'ticket_assignment':
    case 'assign_reassign_tickets':
      return getRawPermissionValue(userOrRole, 'assign_reassign_tickets') === 'Allowed';

    case 'ticket_edit':
      return role !== 'CUSTOMER' && getPermissionScope(userOrRole, 'view_tickets') !== 'NONE';

    case 'ticket_history': {
      const scope = getPermissionScope(userOrRole, 'ticket_history');
      if (scope === 'NONE') return false;
      if (requiredScope) return scope === requiredScope;
      return true;
    }

    case 'ai_tools':
    case 'ai-assistant': {
      const scope = getPermissionScope(userOrRole, 'ai_tools');
      if (scope === 'NONE') return false;
      if (requiredScope) return scope === requiredScope;
      return true;
    }

    case 'knowledge_base':
    case 'knowledge-base':
    case 'publish_kb': {
      const scope = getPermissionScope(userOrRole, 'publish_kb');
      return scope !== 'NONE';
    }

    case 'kb-editor': {
      const scope = getPermissionScope(userOrRole, 'publish_kb');
      return scope === 'FULL' || scope === 'DRAFT';
    }

    case 'kb-publish': {
      const scope = getPermissionScope(userOrRole, 'publish_kb');
      return scope === 'FULL';
    }

    case 'reports_analytics':
    case 'reports':
    case 'view_reports':
    case 'team-performance': {
      const scope = getPermissionScope(userOrRole, 'view_reports');
      if (scope === 'NONE') return false;
      if (requiredScope) return scope === requiredScope;
      return true;
    }

    case 'member_management':
    case 'team-members':
    case 'team-invite':
    case 'invite_members':
      return getRawPermissionValue(userOrRole, 'invite_members') === 'Allowed';

    case 'roles_permissions':
    case 'team-roles':
    case 'edit_roles_permissions': {
      const scope = getPermissionScope(userOrRole, 'edit_roles_permissions');
      return scope !== 'NONE';
    }

    case 'roles-edit': {
      const scope = getPermissionScope(userOrRole, 'edit_roles_permissions');
      return scope === 'EDIT';
    }

    case 'workspace_settings':
    case 'workspace-settings':
    case 'settings-workspace':
    case 'billing_security_settings':
      return getRawPermissionValue(userOrRole, 'billing_security_settings') === 'Allowed';

    // Settings > Team tab: visible to anyone who can manage workspace settings OR members
    case 'settings-team':
      return (
        getRawPermissionValue(userOrRole, 'billing_security_settings') === 'Allowed' ||
        getRawPermissionValue(userOrRole, 'invite_members') === 'Allowed'
      );

    // Settings > AI tab: visible to anyone who can manage workspace settings OR use AI tools
    case 'settings-ai': {
      if (getRawPermissionValue(userOrRole, 'billing_security_settings') === 'Allowed') return true;
      const aiScope = getPermissionScope(userOrRole, 'ai_tools');
      return aiScope !== 'NONE';
    }

    case 'team':
      return (
        can(userOrRole, 'member_management') ||
        can(userOrRole, 'reports_analytics') ||
        can(userOrRole, 'roles_permissions')
      );

    case 'dashboard':
      return can(userOrRole, 'view_tickets');

    case 'settings':
      return true;

    default:
      if (DEFAULT_PERMISSIONS[key]) {
        return getRawPermissionValue(userOrRole, key) !== 'Not allowed';
      }
      return false;
  }
}

/**
 * Backward-compatible canAccess wrapper.
 */
export function canAccess(userOrRole, feature) {
  return can(userOrRole, feature);
}

/**
 * Determine whether a route path can be accessed by the given user.
 */
export function canAccessRoute(path, userOrRole) {
  const cleanPath = String(path || '').split('?')[0].replace(/\/+$/, '') || '/';

  if (cleanPath === '/') {
    return can(userOrRole, 'dashboard');
  }

  if (cleanPath === '/tickets/new') {
    return can(userOrRole, 'ticket_creation');
  }

  if (cleanPath.endsWith('/edit') && cleanPath.startsWith('/tickets/')) {
    return can(userOrRole, 'ticket_edit');
  }

  if (cleanPath === '/tickets' || cleanPath.startsWith('/tickets/')) {
    return can(userOrRole, 'view_tickets');
  }

  if (cleanPath === '/ai-assistant' || cleanPath.startsWith('/ai-assistant/')) {
    return can(userOrRole, 'ai_tools');
  }

  if (cleanPath === '/reports') {
    return can(userOrRole, 'reports_analytics');
  }

  if (cleanPath === '/team/members/invite') {
    return can(userOrRole, 'member_management');
  }

  if (cleanPath === '/team/performance') {
    return can(userOrRole, 'reports_analytics');
  }

  if (cleanPath === '/team/roles') {
    return can(userOrRole, 'roles_permissions');
  }

  if (cleanPath === '/team') {
    return (
      can(userOrRole, 'member_management') ||
      can(userOrRole, 'reports_analytics') ||
      can(userOrRole, 'roles_permissions')
    );
  }

  if (cleanPath === '/settings/general') {
    return can(userOrRole, 'workspace_settings');
  }

  if (cleanPath === '/settings/team') {
    return can(userOrRole, 'settings-team');
  }

  if (cleanPath === '/settings/ai') {
    return can(userOrRole, 'settings-ai');
  }

  if (cleanPath === '/settings' || cleanPath === '/settings/profile' || cleanPath === '/settings/notifications') {
    return true;
  }

  if (cleanPath === '/knowledge-base/categories' || cleanPath === '/categories') {
    return can(userOrRole, 'kb-publish');
  }

  if (cleanPath === '/knowledge-base/articles/new' || cleanPath.match(/^\/knowledge-base\/articles\/[^/]+\/edit$/)) {
    return can(userOrRole, 'kb-editor');
  }

  if (cleanPath === '/knowledge-base' || cleanPath.startsWith('/knowledge-base/')) {
    return can(userOrRole, 'knowledge_base');
  }

  return true;
}

/**
 * Human-readable role label ("Support Agent", "Admin", ...).
 */
export function getRoleLabel(role) {
  switch (String(role || '').toUpperCase()) {
    case 'ADMIN':
      return 'Admin';
    case 'AGENT':
      return 'Support Agent';
    case 'CUSTOMER':
      return 'Customer';
    default:
      return role ? String(role) : '';
  }
}

/**
 * Human-readable feature label for AccessDenied copy.
 */
export function getFeatureLabel(feature) {
  return FEATURES[feature]?.label || 'this page';
}

/**
 * The safest "home" route for a role: the Dashboard when allowed, otherwise /tickets.
 */
export function getHomeRoute(userOrRole) {
  return can(userOrRole, 'dashboard') ? '/' : '/tickets';
}
