import { can, getPermissionScope, canAccessRoute } from '../lib/accessControl.js';

/**
 * sections.js — Central section and permission-aware navigation config.
 *
 * Defines every multi-page feature and single page as an ordered list of
 * sub-pages/views with their gating permissions, scopes, and route paths.
 * Single source of truth for:
 *   - Tab bars (TeamTabs, SettingsTabs, KbTabs, TicketTabs)
 *   - Section landing routes & redirects (Team, Settings, KB, Tickets)
 *   - Sidebar visible items & dynamic targets
 *   - Route guards & direct URL redirection
 */

export const SECTIONS_CONFIG = {
  dashboard: {
    key: 'dashboard',
    label: 'Dashboard',
    basePath: '/',
    pages: [
      {
        key: 'dashboard',
        label: 'Dashboard',
        path: '/',
        permission: 'dashboard',
      },
    ],
  },
  tickets: {
    key: 'tickets',
    label: 'Tickets',
    basePath: '/tickets',
    pages: [
      {
        key: 'all',
        label: 'All tickets',
        path: '/tickets?tab=all',
        tab: 'all',
        permission: 'view_tickets',
        scope: 'ALL',
      },
      {
        key: 'mine',
        label: 'My tickets',
        path: '/tickets?tab=mine',
        tab: 'mine',
        permission: 'view_tickets',
        predicate: (user) => {
          const scope = getPermissionScope(user, 'view_tickets');
          if (scope === 'ASSIGNED' || scope === 'OWN') return true;
          return scope !== 'NONE' && can(user, 'create_tickets');
        },
      },
      {
        key: 'unassigned',
        label: 'Unassigned',
        path: '/tickets?tab=unassigned',
        tab: 'unassigned',
        permission: 'view_tickets',
        predicate: (user) =>
          getPermissionScope(user, 'view_tickets') === 'ALL' &&
          can(user, 'assign_reassign_tickets'),
      },
    ],
    subRoutes: [
      {
        key: 'new',
        path: '/tickets/new',
        permission: 'ticket_creation',
      },
      {
        key: 'detail',
        path: '/tickets/:id',
        permission: 'view_tickets',
      },
      {
        key: 'edit',
        path: '/tickets/:id/edit',
        predicate: (user) => {
          const role = typeof user === 'string' ? user : user?.role;
          return (
            String(role || '').toUpperCase() !== 'CUSTOMER' &&
            getPermissionScope(user, 'view_tickets') !== 'NONE'
          );
        },
      },
    ],
  },
  'ai-assistant': {
    key: 'ai-assistant',
    label: 'AI Assistant',
    basePath: '/ai-assistant',
    pages: [
      {
        key: 'ai-assistant',
        label: 'AI Assistant',
        path: '/ai-assistant',
        permission: 'ai_tools',
      },
    ],
    subRoutes: [
      {
        key: 'ticket',
        path: '/ai-assistant/:ticketId',
        permission: 'ai_tools',
      },
    ],
  },
  'knowledge-base': {
    key: 'knowledge-base',
    label: 'Knowledge Base',
    basePath: '/knowledge-base',
    pages: [
      {
        key: 'overview',
        label: 'Overview',
        path: '/knowledge-base',
        permission: 'knowledge_base',
      },
      {
        key: 'articles',
        label: 'All articles',
        path: '/knowledge-base/articles',
        permission: 'knowledge_base',
      },
      {
        key: 'categories',
        label: 'Categories',
        path: '/knowledge-base/categories',
        // Categories management requires Publish & edit
        permission: 'kb-publish',
      },
    ],
    subRoutes: [
      {
        key: 'new-article',
        path: '/knowledge-base/articles/new',
        permission: 'kb-editor',
      },
      {
        key: 'edit-article',
        path: '/knowledge-base/articles/:id/edit',
        permission: 'kb-editor',
      },
      {
        key: 'detail-article',
        path: '/knowledge-base/articles/:id',
        permission: 'knowledge_base',
      },
    ],
  },
  reports: {
    key: 'reports',
    label: 'Reports',
    basePath: '/reports',
    pages: [
      {
        key: 'reports',
        label: 'Reports',
        path: '/reports',
        permission: 'reports_analytics',
      },
    ],
  },
  team: {
    key: 'team',
    label: 'Team',
    basePath: '/team',
    pages: [
      {
        key: 'members',
        label: 'Members',
        path: '/team',
        permission: 'member_management',
      },
      {
        key: 'performance',
        label: 'Performance',
        path: '/team/performance',
        permission: 'reports_analytics',
      },
      {
        key: 'roles',
        label: 'Roles & permissions',
        path: '/team/roles',
        permission: 'roles_permissions',
      },
    ],
    subRoutes: [
      {
        key: 'invite',
        path: '/team/members/invite',
        permission: 'member_management',
      },
    ],
  },
  settings: {
    key: 'settings',
    label: 'Settings',
    basePath: '/settings',
    pages: [
      {
        key: 'general',
        label: 'General',
        path: '/settings/general',
        permission: 'workspace_settings',
      },
      {
        key: 'profile',
        label: 'Profile',
        path: '/settings/profile',
        permission: null, // always accessible to any signed-in user
      },
      {
        key: 'team',
        label: 'Team',
        path: '/settings/team',
        // Visible when the role can manage workspace settings OR can manage members.
        // (A member-manager can see the routing + member-action cards; workspace_settings controls editing.)
        predicate: (user) => can(user, 'workspace_settings') || can(user, 'member_management'),
      },
      {
        key: 'notifications',
        label: 'Notifications',
        path: '/settings/notifications',
        permission: null, // always accessible to any signed-in user
      },
      {
        key: 'ai',
        label: 'AI',
        path: '/settings/ai',
        // Visible when the role controls workspace AI config OR can use AI tools.
        predicate: (user) => can(user, 'workspace_settings') || can(user, 'ai_tools'),
      },
    ],
  },
};

/**
 * Check whether a single page or sub-route definition is accessible to the user.
 */
export function isPageAccessible(page, userOrRole) {
  if (!page) return false;
  if (typeof page.predicate === 'function') {
    return Boolean(page.predicate(userOrRole));
  }
  if (!page.permission) {
    return true; // null permission = accessible to any signed-in user
  }
  if (page.scope) {
    return can(userOrRole, page.permission, page.scope);
  }
  return can(userOrRole, page.permission);
}

/**
 * Return the ordered list of sub-pages the current role may open in this section.
 */
export function getAccessiblePages(sectionKey, userOrRole) {
  const section = SECTIONS_CONFIG[sectionKey];
  if (!section || !section.pages) return [];
  return section.pages.filter((page) => isPageAccessible(page, userOrRole));
}

/**
 * Return the first accessible path for a section, or null if the role cannot
 * access any page in the section.
 */
export function getDefaultPage(sectionKey, userOrRole) {
  const pages = getAccessiblePages(sectionKey, userOrRole);
  if (!pages || pages.length === 0) return null;

  // Tickets landing customization:
  // For 'ALL' scope: '/tickets' (clean URL showing all tickets)
  // For 'ASSIGNED' / 'OWN' scope: '/tickets?tab=mine'
  if (sectionKey === 'tickets') {
    const scope = getPermissionScope(userOrRole, 'view_tickets');
    if (scope === 'ALL') {
      return '/tickets';
    }
    return '/tickets?tab=mine';
  }

  return pages[0].path;
}

/**
 * Map a route pathname to its enclosing section key.
 */
export function getSectionForPath(path) {
  if (!path) return null;
  const clean = String(path).split('?')[0].replace(/\/+$/, '') || '/';

  if (clean === '/') return 'dashboard';
  if (clean === '/tickets' || clean.startsWith('/tickets/')) return 'tickets';
  if (clean === '/ai-assistant' || clean.startsWith('/ai-assistant/')) return 'ai-assistant';
  if (clean === '/knowledge-base' || clean.startsWith('/knowledge-base/') || clean === '/categories') {
    return 'knowledge-base';
  }
  if (clean === '/reports' || clean.startsWith('/reports/')) return 'reports';
  if (clean === '/team' || clean.startsWith('/team/')) return 'team';
  if (clean === '/settings' || clean.startsWith('/settings/')) return 'settings';

  return null;
}

/**
 * Helper to match a parameterized path pattern like '/tickets/:id' against '/tickets/123'.
 */
function matchPathPattern(pattern, pathname) {
  const regexPattern = pattern
    .replace(/:[a-zA-Z0-9_]+/g, '[^/]+')
    .replace(/\//g, '\\/');
  return new RegExp(`^${regexPattern}$`).test(pathname);
}

/**
 * Check whether the given route path (with optional query string) can be opened
 * by the user.
 */
export function canOpenPath(path, userOrRole) {
  if (!path) return false;
  const [pathnameRaw, searchStr] = String(path).split('?');
  const pathname = pathnameRaw.replace(/\/+$/, '') || '/';
  const searchParams = new URLSearchParams(searchStr || '');
  const tab = searchParams.get('tab');

  // 1. Tickets landing & tab checks
  if (pathname === '/tickets') {
    if (tab) {
      const tabEntry = SECTIONS_CONFIG.tickets.pages.find((p) => p.tab === tab);
      if (tabEntry) {
        return isPageAccessible(tabEntry, userOrRole);
      }
    }
    return getAccessiblePages('tickets', userOrRole).length > 0;
  }

  // 2. Exact match against pages in any section
  for (const section of Object.values(SECTIONS_CONFIG)) {
    for (const page of section.pages) {
      const pagePath = page.path.split('?')[0].replace(/\/+$/, '') || '/';
      if (pathname === pagePath) {
        return isPageAccessible(page, userOrRole);
      }
    }
    if (section.subRoutes) {
      for (const route of section.subRoutes) {
        if (matchPathPattern(route.path, pathname)) {
          return isPageAccessible(route, userOrRole);
        }
      }
    }
  }

  // 3. Fallback to accessControl's canAccessRoute
  return canAccessRoute(pathname, userOrRole);
}

/**
 * Check if the current location is inside a given section for Sidebar active styling.
 */
export function isSectionActive(sectionKey, currentPathname) {
  const clean = String(currentPathname || '').split('?')[0].replace(/\/+$/, '') || '/';
  switch (sectionKey) {
    case 'dashboard':
      return clean === '/';
    case 'tickets':
      return clean === '/tickets' || clean.startsWith('/tickets/');
    case 'ai-assistant':
      return clean === '/ai-assistant' || clean.startsWith('/ai-assistant/');
    case 'knowledge-base':
      return (
        clean === '/knowledge-base' ||
        clean.startsWith('/knowledge-base/') ||
        clean === '/categories'
      );
    case 'reports':
      return clean === '/reports' || clean.startsWith('/reports/');
    case 'team':
      return clean === '/team' || clean.startsWith('/team/');
    case 'settings':
      return clean === '/settings' || clean.startsWith('/settings/');
    default:
      return false;
  }
}
