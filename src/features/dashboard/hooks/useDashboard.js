import { useQuery } from '@tanstack/react-query';
import dashboardService from '../services/dashboardService';

export const DASHBOARD_QUERY_KEYS = {
  all: ['dashboard'],
  stats: (filters = {}, scopeKey = 'NONE') => [
    ...DASHBOARD_QUERY_KEYS.all,
    'stats',
    filters,
    scopeKey,
  ],
};

/**
 * Hook to fetch the permission-scoped dashboard data.
 * Scope (own / assigned / all tickets, plus workspace / own performance) is
 * decided by the backend from the authenticated session and saved matrix.
 * Including `scopeKey` in the query key ensures live matrix changes reflected
 * in `/auth/me` trigger an immediate refetch without serving stale workload rows.
 *
 * @param {Object} [filters] - { page, limit, startDate, endDate }
 *   startDate / endDate are YYYY-MM-DD strings (UTC) and are optional.
 *   When omitted the backend defaults to the last 7 UTC calendar days for
 *   the volume chart and all-time aggregates for KPIs.
 * @param {Object} [options]
 * @param {boolean} [options.enabled=true]
 * @param {string} [options.scopeKey='NONE']
 */
export function useDashboard(filters = {}, { enabled = true, scopeKey = 'NONE' } = {}) {
  return useQuery({
    queryKey: DASHBOARD_QUERY_KEYS.stats(filters, scopeKey),
    queryFn: () => dashboardService.getDashboard(filters),
    enabled,
    placeholderData: (previousData, previousQuery) => {
      if (!previousData) return undefined;
      if (previousQuery?.queryKey?.[3] === scopeKey) return previousData;
      const rest = { ...previousData };
      delete rest.agent_workload;
      return rest;
    },
  });
}
