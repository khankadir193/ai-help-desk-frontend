import axios from 'axios';
import { getErrorMessage } from '../utils/errorHandler';

// Single source of truth for the API origin. Strip trailing slashes so a
// value like ".../api/v1/" cannot produce double slashes in request URLs.
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? 'http://localhost:3000/api/v1' : '')
).replace(/\/+$/, '');

const SAFE_METHODS = new Set(['get', 'head', 'options']);
let cachedCsrfToken = null;
let csrfTokenPromise = null;

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  // 60s timeout to tolerate Render free-tier cold starts
  timeout: 60000,
  // Required so HttpOnly session cookies (helpdesk.sid) and CSRF cookies are sent
  withCredentials: true,
});

export function clearCsrfToken() {
  cachedCsrfToken = null;
}

export async function ensureCsrfToken(forceRefresh = false) {
  if (!forceRefresh && cachedCsrfToken) {
    return cachedCsrfToken;
  }
  if (!csrfTokenPromise) {
    csrfTokenPromise = apiClient
      .get('/auth/csrf-token')
      .then((payload) => {
        cachedCsrfToken =
          payload?.data?.csrfToken || payload?.csrfToken || null;
        return cachedCsrfToken;
      })
      .finally(() => {
        csrfTokenPromise = null;
      });
  }
  return csrfTokenPromise;
}

// Request Interceptor: Attach CSRF token and X-Requested-With on state-changing requests
apiClient.interceptors.request.use(async (config) => {
  config.headers = config.headers || {};
  config.headers['X-Requested-With'] = 'XMLHttpRequest';

  const method = String(config.method || 'get').toLowerCase();
  if (!SAFE_METHODS.has(method)) {
    const token = await ensureCsrfToken();
    if (token) {
      config.headers['X-CSRF-Token'] = token;
    }
  }
  return config;
});

// Response Interceptor: Centralized Error Normalization, CSRF Retry & Session Expiry
apiClient.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const status = error.response?.status;
    error.status = status;

    // Transparently refresh CSRF token and retry once if token rotated or expired
    if (
      status === 403 &&
      error.config &&
      !error.config._csrfRetried &&
      String(error.response?.data?.message || '')
        .toLowerCase()
        .includes('csrf')
    ) {
      error.config._csrfRetried = true;
      clearCsrfToken();
      try {
        const freshToken = await ensureCsrfToken(true);
        if (freshToken) {
          error.config.headers = error.config.headers || {};
          error.config.headers['X-CSRF-Token'] = freshToken;
          return apiClient.request(error.config);
        }
      } catch {
        // Fall through to standard error handling
      }
    }

    error.userMessage = getErrorMessage(error);

    if (status === 401) {
      const requestUrl = error.config?.url || '';
      const isAuthEndpoint =
        requestUrl.includes('/auth/me') ||
        requestUrl.includes('/auth/login') ||
        requestUrl.includes('/auth/register');

      if (!isAuthEndpoint) {
        clearCsrfToken();
        window.dispatchEvent(new CustomEvent('auth:session-expired'));
      }
    }

    if (status === 403) {
      const requestUrl = error.config?.url || '';
      if (!requestUrl.includes('/auth/me')) {
        window.dispatchEvent(new CustomEvent('auth:permission-denied'));
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
export { apiClient };
