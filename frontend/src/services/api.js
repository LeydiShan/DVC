import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('dvc_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const reqUrl = error.config?.url || '';
    const isAuthAttempt =
      reqUrl.includes('/auth/login') ||
      reqUrl.includes('/auth/register-cliente') ||
      reqUrl.includes('/public/');
    if (error.response?.status === 401 && !isAuthAttempt) {
      localStorage.removeItem('dvc_token');
      localStorage.removeItem('dvc_user');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/mi-envio') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
