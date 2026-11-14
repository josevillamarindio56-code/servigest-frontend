// Layout Corporativo con Barra Lateral y Campana de Notificaciones en Tiempo Real (SSE)
// (I3 - Rubén García & I4 - Jonathan Vergara - Semana 2)
import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import apiClient, { API_BASE_URL } from '../api/client';

export default function Layout({ children }) {
  const { usuario, token, logout } = useAuth();
  const navigate = useNavigate();

  const [notificaciones, setNotificaciones] = useState([]);
  const [noLeidas, setNoLeidas] = useState(0);
  const [mostrarNotif, setMostrarNotif] = useState(false);

  const rol = usuario?.rol || '';
  const puedeVerCatalogos = ['administrador', 'coordinador'].includes(rol);

  async function cargarNotificaciones() {
    try {
      const res = await apiClient.get('/notificaciones?limite=20');
      const items = res.data?.data || [];
      setNotificaciones(items);
      setNoLeidas(res.data?.meta?.noLeidas ?? items.filter((n) => !n.leida).length);
    } catch (_) {
      // Silencioso en caso de desconexión temporal
    }
  }

  useEffect(() => {
    if (!token) return;
    cargarNotificaciones();

    // Conexión en tiempo real mediante Server-Sent Events (SSE)
    const streamUrl = `${API_BASE_URL}/notificaciones/stream?token=${encodeURIComponent(token)}`;
    let es = null;
    try {
      es = new EventSource(streamUrl);
      es.addEventListener('notificacion', (ev) => {
        try {
          const nueva = JSON.parse(ev.data);
          setNotificaciones((prev) => [nueva, ...prev.filter((item) => item.id !== nueva.id)].slice(0, 25));
          setNoLeidas((c) => c + 1);
        } catch (_) {
          cargarNotificaciones();
        }
      });
    } catch (_) {
      // Fallback en caso de que EventSource no esté disponible
    }

    return () => {
      if (es) es.close();
    };
  }, [token]);

  async function marcarUnaLeida(id) {
    try {
      await apiClient.patch(`/notificaciones/${id}/leida`);
      setNotificaciones((prev) => prev.map((n) => (n.id === id ? { ...n, leida: true } : n)));
      setNoLeidas((c) => Math.max(0, c - 1));
    } catch (_) {}
  }

  async function marcarTodas() {
    try {
      await apiClient.patch('/notificaciones/leer-todas');
      setNotificaciones((prev) => prev.map((n) => ({ ...n, leida: true })));
      setNoLeidas(0);
    } catch (_) {}
  }

  async function manejarLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">SG</div>
          <div>
            <div className="sidebar-brand">ServiGest Ecuador</div>
            <div className="sidebar-subtitle">Gestión de Servicios Técnicos</div>
          </div>
        </div>

        <nav className="nav-links" aria-label="Navegación principal">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="7" height="9" rx="1" />
              <rect x="14" y="3" width="7" height="5" rx="1" />
              <rect x="14" y="12" width="7" height="9" rx="1" />
              <rect x="3" y="16" width="7" height="5" rx="1" />
            </svg>
            <span>Dashboard Gerencial</span>
          </NavLink>

          <NavLink to="/solicitudes" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 11l3 3L22 4" />
              <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
            </svg>
            <span>Solicitudes de Servicio</span>
          </NavLink>

          {puedeVerCatalogos && (
            <NavLink to="/catalogos" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
              <span>Catálogos y Directorio</span>
            </NavLink>
          )}

          <NavLink to="/perfil" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            <span>Mi Perfil y Seguridad</span>
          </NavLink>
        </nav>

        <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.1)', fontSize: '0.78rem', color: '#94a3b8' }}>
          <div>Sesión activa como:</div>
          <div style={{ color: '#ffffff', fontWeight: 600, marginTop: '0.15rem', textTransform: 'capitalize' }}>
            {usuario?.nombre} ({rol})
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div>
            <span style={{ fontWeight: 700, color: '#0f172a' }}>{usuario?.nombre}</span>{' '}
            <span style={{ color: '#64748b', fontSize: '0.85rem' }}>({usuario?.correo})</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            {/* Campana de Notificaciones SSE */}
            <div className="notif-wrapper">
              <button
                type="button"
                className="notif-btn"
                title="Notificaciones en tiempo real"
                aria-label="Notificaciones"
                onClick={() => setMostrarNotif((v) => !v)}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 01-3.46 0" />
                </svg>
                {noLeidas > 0 && <span className="notif-count">{noLeidas}</span>}
              </button>

              {mostrarNotif && (
                <div className="notif-dropdown">
                  <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '0.86rem' }}>Notificaciones ({noLeidas} nuevas)</strong>
                    {noLeidas > 0 && (
                      <button type="button" className="btn btn-outline btn-sm" onClick={marcarTodas}>
                        Marcar todas leídas
                      </button>
                    )}
                  </div>

                  {notificaciones.length === 0 ? (
                    <div style={{ padding: '1.25rem', color: '#64748b', fontSize: '0.84rem', textAlign: 'center' }}>
                      No tienes notificaciones registradas.
                    </div>
                  ) : (
                    notificaciones.map((n) => (
                      <div key={n.id} className={`notif-item ${!n.leida ? 'unread' : ''}`}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                          <span className="badge badge-neutral" style={{ fontSize: '0.65rem' }}>{n.tipo}</span>
                          <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                            {n.creadaEn ? new Date(n.creadaEn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                          </span>
                        </div>
                        <div style={{ marginTop: '0.3rem', color: '#0f172a' }}>{n.mensaje}</div>
                        {!n.leida && (
                          <div style={{ marginTop: '0.35rem' }}>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => marcarUnaLeida(n.id)}>
                              Marcar como leída
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            <span className="badge badge-rol">{rol}</span>
            <button type="button" className="btn btn-outline btn-sm" onClick={manejarLogout}>
              Cerrar sesión
            </button>
          </div>
        </header>

        <main className="content-container">{children}</main>
      </div>
    </div>
  );
}
