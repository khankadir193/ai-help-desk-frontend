import { useAuth } from '../../features/auth/hooks/useAuth';
import { can } from '../../lib/accessControl';

/**
 * <Can permission="..." scope="..." user={...}>
 *
 * Permission wrapper component that renders its children ONLY when the
 * current user (or passed user) has the requested permission and optional scope.
 * When not allowed, renders fallback (default null) — never disabled or greyed out.
 */
export default function Can({
  permission,
  scope = null,
  user = null,
  children,
  fallback = null,
}) {
  const { user: authUser, role } = useAuth();
  const effectiveUser = user || authUser || role;

  if (!can(effectiveUser, permission, scope)) {
    return fallback;
  }

  return children;
}
