import apiClient from '../lib/axios';
import { API_ENDPOINTS } from '../constants/apiEndpoints';

const searchService = {
  /**
   * Role-scoped global search across tickets and KB articles.
   * Server enforces RBAC visibility on every group.
   */
  globalSearch: async (q, { limit = 5, signal } = {}) => {
    const response = await apiClient.get(API_ENDPOINTS.SEARCH, {
      params: { q, limit },
      signal,
    });
    return response?.data ?? response ?? {
      query: q,
      groups: { tickets: [], kb_articles: [] },
      permissions: { can_view_tickets: false, can_view_kb: false },
    };
  },
};

export default searchService;
