// frontend/src/services/api.ts
import axios, { AxiosRequestConfig } from 'axios';

/**
 * Resolve the backend API base URL.
 *
 * Priority:
 *   1. REACT_APP_API_URL environment variable (production builds)
 *   2. Relative "/api" (CRA proxy or same-origin)
 */
function resolveApiBaseUrl(): string {
  if (process.env.REACT_APP_API_URL) {
    return process.env.REACT_APP_API_URL;
  }

  // Prefer relative path to avoid hardcoded hosts/ports.
  return '/api';
}

const API_BASE_URL: string = resolveApiBaseUrl();

const config: AxiosRequestConfig = {
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
};

export const api = axios.create(config);

// ---------------------------------------------------------------------------
// Request interceptor — attach Authorization + X-Context-Id headers
// ---------------------------------------------------------------------------
api.interceptors.request.use((cfg) => {
  // Attach JWT token from local storage
  const token = localStorage.getItem('token');
  if (token && cfg.headers) {
    cfg.headers['Authorization'] = `Bearer ${token}`;
  }

  // Attach context ID (read from env or local storage)
  const contextId = process.env.REACT_APP_CONTEXT_ID || localStorage.getItem('contextId');
  if (!contextId) {
    throw new Error(
      'Missing contextId. Set REACT_APP_CONTEXT_ID or localStorage("contextId") before calling the API.'
    );
  }
  if (cfg.headers) cfg.headers['X-Context-Id'] = contextId;

  if (process.env.NODE_ENV === 'development') {
    const method = String(cfg.method || 'unknown').toUpperCase();
    console.log(`[API] ${method} ${cfg.baseURL}${cfg.url}`);
  }

  return cfg;
});

// ---------------------------------------------------------------------------
// Response interceptor — enhanced error logging
// ---------------------------------------------------------------------------
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      console.error('API Error:', {
        status: error.response.status,
        statusText: error.response.statusText,
        data: error.response.data,
        url: error.config?.url,
      });
    } else if (error.request) {
      console.error('Network Error:', {
        message: 'No response from server',
        url: error.config?.url,
        timeout: error.code === 'ECONNABORTED',
      });
    } else {
      console.error('Request Error:', error.message);
    }
    return Promise.reject(error);
  }
);

export default api;
