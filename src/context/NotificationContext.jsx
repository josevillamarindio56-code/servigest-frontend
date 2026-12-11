// Contexto de Notificaciones en Tiempo Real mediante Server-Sent Events (SSE)
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';
import apiClient, { API_BASE_URL } from '../api/client';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { token, autenticado } = useAuth();
  const [notificaciones, setNotificaciones] = useState([]);
  const [noLeidas, setNoLeidas] = useState(0);
  const [estadoSSE, setEstadoSSE] = useState('disconnected'); // 'connected' | 'reconnecting' | 'disconnected'

  const recargarNotificaciones = useCallback(async () => {
    if (!token) return;
    try {
      const res = await apiClient.get('/notificaciones?limite=30');
      const items = res.data?.data || [];
      setNotificaciones(items);
      setNoLeidas(res.data?.meta?.noLeidas ?? items.filter((n) => !n.leida).length);
    } catch {
      // Silencioso en caso de desconexión momentánea
    }
  }, [token]);

  useEffect(() => {
    if (!autenticado || !token) {
      setNotificaciones([]);
      setNoLeidas(0);
      setEstadoSSE('disconnected');
      return;
    }

    recargarNotificaciones();
    setEstadoSSE('reconnecting');

    const streamUrl = `${API_BASE_URL}/notificaciones/stream?token=${encodeURIComponent(token)}`;
    let es = null;
    try {
      es = new EventSource(streamUrl);
      es.onopen = () => {
        setEstadoSSE('connected');
      };
      es.addEventListener('conectado', () => {
        setEstadoSSE('connected');
      });
      es.addEventListener('chat_ayuda', (ev) => {
        setEstadoSSE('connected');
        try {
          const msg = JSON.parse(ev.data);
          window.dispatchEvent(new CustomEvent('servigest:chat_ayuda', { detail: msg }));
        } catch {
          // ignorar formato inesperado
        }
      });
      es.addEventListener('notificacion', (ev) => {
        setEstadoSSE('connected');
        try {
          const nueva = JSON.parse(ev.data);
          setNotificaciones((prev) => [nueva, ...prev.filter((i) => i.id !== nueva.id)].slice(0, 35));
          setNoLeidas((c) => c + 1);
        } catch {
          recargarNotificaciones();
        }
      });
      es.onerror = () => {
        if (es && es.readyState === EventSource.CLOSED) {
          setEstadoSSE('disconnected');
        } else {
          setEstadoSSE('reconnecting');
        }
      };
    } catch {
      setEstadoSSE('disconnected');
    }

    return () => {
      if (es) es.close();
    };
  }, [autenticado, token, recargarNotificaciones]);

  async function marcarLeida(id) {
    try {
      await apiClient.patch(`/notificaciones/${id}/leida`);
      setNotificaciones((prev) => prev.map((n) => (n.id === id ? { ...n, leida: true } : n)));
      setNoLeidas((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  }

  async function marcarTodasLeidas() {
    try {
      await apiClient.patch('/notificaciones/leer-todas');
      setNotificaciones((prev) => prev.map((n) => ({ ...n, leida: true })));
      setNoLeidas(0);
    } catch {
      // ignore
    }
  }

  return (
    <NotificationContext.Provider
      value={{
        notificaciones,
        noLeidas,
        estadoSSE,
        recargarNotificaciones,
        marcarLeida,
        marcarTodasLeidas,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications debe usarse dentro de <NotificationProvider>');
  return ctx;
}
