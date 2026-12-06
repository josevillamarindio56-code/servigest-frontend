// Cliente HTTP centralizado con inyección automática de token JWT (I3 - Rubén García)
import axios from 'axios';

const rawApiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').trim();
export const API_BASE_URL = rawApiUrl.replace(/\/+$/, '');

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor de solicitud: adjunta Authorization: Bearer <token>
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('servigest_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Helper para extraer mensaje de error estandarizado del backend ({ data, error })
export function extraerMensajeError(err) {
  return (
    err?.response?.data?.error?.mensaje ||
    err?.response?.data?.error?.message ||
    err?.message ||
    'Error de conexión con el servidor'
  );
}

export default apiClient;
