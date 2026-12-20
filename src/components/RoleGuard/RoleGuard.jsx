import { Outlet, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { can, canAccessRoute, getFeatureLabel } from '../../lib/accessControl';
import {
  canOpenPath,
  getDefaultPage,
  getSectionForPath,
} from '../../config/sections';
import AccessDenied from '../AccessDenied/AccessDenied';
import Spinner from '../feedback/Spinner/Spinner';

/**
 * RoleGuard — permission and section-aware route gate.
 *
 * Verifies that the authenticated user has permission to open the route.
 * When a user attempts to directly open a forbidden sub-page within an
 * accessible section (e.g. an Agent opening /settings/general or /team/members/invite),
 * this guard immediately redirects (replace: true) to the section's first accessible
 * sub-page without flashing the AccessDenied screen or making unauthorized API calls.
 *
 * AccessDenied is presented only when the user's role has zero accessible pages
 * in the entire section or when no fallback page exists.
 */
export default function RoleGuard({ feature, permission, route, children }) {
  const { role, user, isLoading } = useAuth();
  const location = useLocation();

  // Polished skeleton while initial session restores so nothing flashes
  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '48px 24px' }} aria-busy="true">
        <Spinner size="md" label="Checking permissions..." />
      </div>
    );
  }

  const actor = user || role;
  const targetRoute = route || (location.pathname + location.search);
  const cleanPathname = location.pathname.replace(/\/+$/, '') || '/';

  const isAllowed = (() => {
    // If explicit permission prop provided
    if (permission) {
      if (!can(actor, permission)) return false;
    }
    // If explicit feature prop provided
    if (feature) {
      if (!can(actor, feature)) return false;
    }
    // Check against central canOpenPath
    if (!canOpenPath(targetRoute, actor)) {
      return false;
    }
    return canAccessRoute(cleanPathname, actor);
  })();

  if (isAllowed) {
    return children ?? <Outlet />;
  }

  // If forbidden, attempt automatic redirect to the section's default accessible page
  const sectionKey = getSectionForPath(cleanPathname);
  if (sectionKey) {
    const defaultPage = getDefaultPage(sectionKey, actor);
    if (defaultPage && defaultPage !== targetRoute) {
      return <Navigate to={defaultPage} replace />;
    }
  }

  const labelKey = feature || permission || 'this page';

  return (
    <AccessDenied
      featureName={getFeatureLabel(labelKey)}
      role={role}
    />
  );
}
