import axios from 'axios';

const RAW_API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://soko-point-pos.vercel.app/api/v1';

const NORMALIZED_BASE_URL = RAW_API_URL.replace(/\/+$/, '').endsWith('/api/v1')
  ? RAW_API_URL.replace(/\/+$/, '')
  : `${RAW_API_URL.replace(/\/+$/, '')}/api/v1`;

const api = axios.create({
  baseURL: NORMALIZED_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    // Prevent duplicate /api/v1/api/v1/... paths from any caller
    if (typeof config.url === 'string' && /^\/?api\/v1\//i.test(config.url)) {
      config.url = config.url.replace(/^\/?api\/v1/i, '');
    }

    if (typeof window !== 'undefined') {
      const url = config.url || '';
      const isPublicAuth =
        url.includes('/auth/login') || url.includes('/auth/register');

      if (!isPublicAuth) {
        const token = localStorage.getItem('token');
        if (token && token !== 'null' && token !== 'undefined') {
          config.headers.Authorization = `Bearer ${token}`;
        }

        const tenantId =
          localStorage.getItem('tenantId') ||
          (() => {
            try {
              const user = JSON.parse(localStorage.getItem('user') || '{}');
              return user?.tenantId || '';
            } catch {
              return '';
            }
          })();

        if (tenantId) {
          config.headers['x-tenant-id'] = tenantId;
        }
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;