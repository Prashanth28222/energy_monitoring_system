import axios from 'axios';

const API = axios.create({ baseURL: '/api' });

// Attach JWT to every request
API.interceptors.request.use(cfg => {
  const token = localStorage.getItem('ew_token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

// Auth
export const login = (data) => API.post('/auth/login', data);
export const register = (data) => API.post('/auth/register', data);
export const getMe = () => API.get('/auth/me');

// Devices
export const getDevices = () => API.get('/devices');
export const addDevice = (data) => API.post('/devices', data);
export const updateDevice = (id, data) => API.put(`/devices/${id}`, data);
export const deleteDevice = (id) => API.delete(`/devices/${id}`);

// Readings
export const getReadings = (params) => API.get('/readings', { params });
export const addReading = (data) => API.post('/readings', data);
export const exportReadingsCSV = (params) => {
  const token = localStorage.getItem('ew_token');
  const qs = new URLSearchParams(params).toString();
  const url = `/api/readings/export${qs ? '?' + qs : ''}`;
  const a = document.createElement('a');
  a.href = url;
  a.setAttribute('download', `energy-readings-${Date.now()}.csv`);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
};

// Stats
export const getStats = () => API.get('/stats');

// Analytics
export const getAnalytics = () => API.get('/analytics');

// Budget
export const getBudgets = () => API.get('/budget');
export const saveBudget = (data) => API.post('/budget', data);

// Recommendations
export const getRecommendations = () => API.get('/recommendations');

// Alerts
export const getAlerts = () => API.get('/alerts');
export const resolveAlert = (id) => API.put(`/alerts/${id}/resolve`);

// Seed
export const seedData = () => API.post('/seed');
