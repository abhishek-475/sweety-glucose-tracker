import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

// Send the login token with every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Turn any error into a clear message for the UI
export function getErrorMessage(err) {
  return err.response?.data?.error || 'Could not reach the server. Please try again.';
}

export default api;