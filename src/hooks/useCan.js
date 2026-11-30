import { useMemo } from 'react';
import { useAuth } from '../features/auth/hooks/useAuth';
import { can, canAccessRoute } from '../lib/accessControl';

/**
 * useCan hook — reactive hook to check permissions.
 *
 * Usage:
 *   const canCreate = useCan('ticket_creation');
 *   const canManage = useCan('member_management');
 *   const canViewWorkspaceReports = useCan('view_reports', 'WORKSPACE');
 */
export function useCan(permission, scope = null) {
  const { user, role } = useAuth();
  return useMemo(() => {
    return can(user || role, permission, scope);
  }, [user, role, permission, scope]);
}

/**
 * useCanAccessRoute hook — reactive hook to check route access.
 */
export function useCanAccessRoute(path) {
  const { user, role } = useAuth();
  return useMemo(() => {
    return canAccessRoute(path, user || role);
  }, [user, role, path]);
}

export default useCan;
