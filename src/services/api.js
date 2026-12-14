import axios from 'axios';

const isLocalHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const DEFAULT_API_BASE = isLocalHost
  ? '/api/v1'
  : 'https://apicrm.fundingbridge.co.in/api/v1';

export const API_BASE = (import.meta.env.VITE_API_URL || DEFAULT_API_BASE).replace(/\/+$/, '');
export const SOCKET_BASE = (
  import.meta.env.VITE_SOCKET_URL ||
  (API_BASE.startsWith('http') ? API_BASE.replace(/\/api\/v1$/, '') : '/')
).replace(/\/+$/, '') || '/';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('fb_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise = null;

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry && !originalRequest.url.includes('/auth/login')) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('fb_refresh_token');
      if (refreshToken) {
        try {
          if (!refreshPromise) {
            refreshPromise = axios.post(`${API_BASE}/auth/refresh`, { refreshToken });
          }
          const { data } = await refreshPromise;
          refreshPromise = null;
          const { accessToken, refreshToken: newRefresh } = data.data;
          localStorage.setItem('fb_access_token', accessToken);
          localStorage.setItem('fb_refresh_token', newRefresh);
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        } catch {
          refreshPromise = null;
          localStorage.removeItem('fb_access_token');
          localStorage.removeItem('fb_refresh_token');
          localStorage.removeItem('fb_user');
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export async function downloadBlob(url, filename) {
  const res = await api.get(url, { responseType: 'blob' });
  const blobUrl = window.URL.createObjectURL(new Blob([res.data]));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}

export default api;
