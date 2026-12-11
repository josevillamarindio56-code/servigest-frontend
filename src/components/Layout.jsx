// Layout Empresarial ServiGest Ecuador — Navegación por Rol, Topbar, Campana SSE y Modal de Cierre
import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import BrandLogo from './BrandLogo';
import ChatAyudaWidget from './ChatAyudaWidget';

const RUTAS_TITULO = {
  '/': 'Panel principal',
  '/solicitudes': 'Solicitudes',
  '/reservas': 'Historial de reservas',
  '/solicitudes/nueva': 'Nueva solicitud',
  '/asignaciones': 'Asignación de técnico',
  '/reaperturas': 'Reapertura de solicitud',
  '/tecnicos': 'Gestión de técnicos',
  '/clientes': 'Clientes y sedes',
  '/catalogos': 'Catálogos técnicos y SLA',
  '/usuarios': 'Usuarios y roles',
  '/perfil': 'Perfil y notificaciones',
};

function obtenerTituloRuta(pathname, rol) {
  if (pathname === '/') {
    if (rol === 'administrador') return 'Dashboard gerencial';
    if (rol === 'coordinador') return 'Dashboard operativo';
    if (rol === 'tecnico') return 'Mi panel de trabajo';
    return 'Mi panel de seguimiento';
  }
  if (/^\/solicitudes\/\d+\/asignar$/.test(pathname)) return 'Asignación de técnico';
  if (/^\/solicitudes\/\d+\/reabrir$/.test(pathname)) return 'Reapertura de solicitud';
  if (/^\/solicitudes\/\d+$/.test(pathname)) return 'Detalle de solicitud';
  return RUTAS_TITULO[pathname] || 'ServiGest';
}

function obtenerMenuPorRol(rol) {
  if (rol === 'administrador') {
    return [
      { to: '/', label: 'Dashboard gerencial', end: true, icon: 'dashboard' },
      { to: '/solicitudes', label: 'Solicitudes', icon: 'solicitudes' },
      { to: '/reservas', label: 'Historial de reservas', icon: 'reservas' },
      { to: '/reaperturas', label: 'Reaperturas', icon: 'reaperturas' },
      { to: '/tecnicos', label: 'Técnicos', icon: 'tecnicos' },
      { to: '/clientes', label: 'Clientes y sedes', icon: 'clientes' },
      { to: '/catalogos', label: 'Catálogos y SLA', icon: 'catalogos' },
      { to: '/usuarios', label: 'Usuarios', icon: 'usuarios' },
      { to: '/perfil', label: 'Perfil', icon: 'perfil' },
    ];
  }
  if (rol === 'coordinador') {
    return [
      { to: '/', label: 'Dashboard operativo', end: true, icon: 'dashboard' },
      { to: '/solicitudes', label: 'Solicitudes', end: true, icon: 'solicitudes' },
      { to: '/solicitudes/nueva', label: 'Nueva solicitud', icon: 'nueva' },
      { to: '/reservas', label: 'Historial de reservas', icon: 'reservas' },
      { to: '/asignaciones', label: 'Asignaciones', icon: 'asignaciones' },
      { to: '/tecnicos', label: 'Técnicos', icon: 'tecnicos' },
      { to: '/clientes', label: 'Clientes y sedes', icon: 'clientes' },
      { to: '/reaperturas', label: 'Reaperturas', icon: 'reaperturas' },
      { to: '/perfil', label: 'Perfil', icon: 'perfil' },
    ];
  }
  if (rol === 'tecnico') {
    return [
      { to: '/', label: 'Mi panel', end: true, icon: 'dashboard' },
      { to: '/solicitudes', label: 'Mis solicitudes', icon: 'solicitudes' },
      { to: '/reservas', label: 'Historial de reservas', icon: 'reservas' },
      { to: '/perfil', label: 'Perfil', icon: 'perfil' },
    ];
  }
  return [
    { to: '/', label: 'Mi panel', end: true, icon: 'dashboard' },
    { to: '/solicitudes/nueva', label: 'Nueva solicitud', icon: 'nueva' },
    { to: '/solicitudes', label: 'Mis solicitudes', end: true, icon: 'solicitudes' },
    { to: '/reservas', label: 'Historial de reservas', icon: 'reservas' },
    { to: '/perfil', label: 'Perfil', icon: 'perfil' },
  ];
}

function MenuIcon({ name }) {
  const props = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.85 };
  switch (name) {
    case 'dashboard':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case 'reservas':
      return (
        <svg {...props}>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      );
    case 'solicitudes':
      return (
        <svg {...props}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
        </svg>
      );
    case 'nueva':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <line x1="12" y1="8" x2="12" y2="16" />
          <line x1="8" y1="12" x2="16" y2="12" />
        </svg>
      );
    case 'asignaciones':
      return (
        <svg {...props}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="8.5" cy="7" r="4" />
          <polyline points="17 11 19 13 23 9" />
        </svg>
      );
    case 'reaperturas':
      return (
        <svg {...props}>
          <polyline points="1 4 1 10 7 10" />
          <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
        </svg>
      );
    case 'tecnicos':
      return (
        <svg {...props}>
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
        </svg>
      );
    case 'clientes':
      return (
        <svg {...props}>
          <path d="M3 21h18" />
          <path d="M5 21V7l8-4v18" />
          <path d="M19 21V11l-6-4" />
        </svg>
      );
    case 'catalogos':
      return (
        <svg {...props}>
          <line x1="8" y1="6" x2="21" y2="6" />
          <line x1="8" y1="12" x2="21" y2="12" />
          <line x1="8" y1="18" x2="21" y2="18" />
          <line x1="3" y1="6" x2="3.01" y2="6" />
          <line x1="3" y1="12" x2="3.01" y2="12" />
          <line x1="3" y1="18" x2="3.01" y2="18" />
        </svg>
      );
    case 'usuarios':
      return (
        <svg {...props}>
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      );
  }
}

export default function Layout({ children }) {
  const { usuario, logout } = useAuth();
  const { notificaciones, noLeidas, estadoSSE, marcarLeida, marcarTodasLeidas } = useNotifications();
  const location = useLocation();
  const navigate = useNavigate();

  const [menuAbierto, setMenuAbierto] = useState(false);
  const [mostrarNotif, setMostrarNotif] = useState(false);
  const [mostrarModalSalir, setMostrarModalSalir] = useState(false);

  // Cerrar drawer móvil y popover con Escape, cambio de ruta o redimensionado
  useEffect(() => {
    setMenuAbierto(false);
    setMostrarNotif(false);
  }, [location.pathname]);

  useEffect(() => {
    function manejarKeyDown(e) {
      if (e.key === 'Escape') {
        setMenuAbierto(false);
        setMostrarNotif(false);
        setMostrarModalSalir(false);
      }
    }
    function manejarResize() {
      setMostrarNotif(false);
      if (window.innerWidth > 820) setMenuAbierto(false);
    }
    window.addEventListener('keydown', manejarKeyDown);
    window.addEventListener('resize', manejarResize);
    return () => {
      window.removeEventListener('keydown', manejarKeyDown);
      window.removeEventListener('resize', manejarResize);
    };
  }, []);

  const rol = String(usuario?.rol || '').toLowerCase();
  const menuItems = obtenerMenuPorRol(rol);
  const tituloActual = obtenerTituloRuta(location.pathname, rol);

  const iniciales = (usuario?.nombre || 'SG')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  async function confirmarLogout() {
    setMostrarModalSalir(false);
    await logout();
    navigate('/login', { replace: true });
  }

  const sseLabel =
    estadoSSE === 'connected' ? 'SSE Conectada' : estadoSSE === 'reconnecting' ? 'SSE Reconectando' : 'SSE Inactiva';

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${menuAbierto ? 'open' : ''}`}
        onClick={() => setMenuAbierto(false)}
      />

      <aside className={`sidebar ${menuAbierto ? 'open' : ''}`}>
        <div className="sidebar-brand-wrap">
          <Link
            to="/"
            onClick={() => setMenuAbierto(false)}
            title="Ir al panel principal"
            style={{ display: 'inline-block', textDecoration: 'none' }}
          >
            <BrandLogo variant="dark" height={40} />
          </Link>
        </div>

        <div className="sidebar-section-label">Espacio de trabajo</div>

        <nav className="nav-links" aria-label="Navegación principal">
          {menuItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={Boolean(item.end)}
              onClick={() => setMenuAbierto(false)}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <MenuIcon name={item.icon} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="nav-link sidebar-logout-btn"
            onClick={() => setMostrarModalSalir(true)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMenuAbierto((v) => !v)}
              aria-label="Abrir menú de navegación"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>

            <div className="breadcrumb">
              <span className="breadcrumb-prefix">ServiGest</span>
              <span className="breadcrumb-prefix">/</span>
              <strong>{tituloActual}</strong>
            </div>
          </div>

          <div className="topbar-right">
            <span className="role-chip">{rol}</span>

            <span className="sse-status-chip" title="Estado del canal de notificaciones en tiempo real">
              <span className={`sse-dot ${estadoSSE}`} />
              <span>{sseLabel}</span>
            </span>

            {/* Campana de Notificaciones SSE */}
            <div className="notif-wrapper">
              <button
                type="button"
                className="notif-btn"
                onClick={() => setMostrarNotif((v) => !v)}
                aria-label="Notificaciones"
                title="Notificaciones en tiempo real"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                {noLeidas > 0 && <span className="notif-badge">{noLeidas}</span>}
              </button>

              {mostrarNotif && (
                <div className="notif-dropdown">
                  <div
                    style={{
                      padding: '0.85rem 1rem',
                      borderBottom: '1px solid var(--border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '0.92rem', color: 'var(--petrol-900)' }}>Notificaciones</strong>
                      <div className="mono" style={{ fontSize: '0.68rem', color: 'var(--petrol-600)' }}>
                        TIEMPO REAL &bull; SSE
                      </div>
                    </div>
                    {noLeidas > 0 && (
                      <button
                        type="button"
                        onClick={marcarTodasLeidas}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--copper-600)',
                          fontWeight: 600,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                        }}
                      >
                        Marcar todas leídas
                      </button>
                    )}
                  </div>

                  {notificaciones.length === 0 ? (
                    <div style={{ padding: '1.5rem 1rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                      No hay notificaciones registradas.
                    </div>
                  ) : (
                    notificaciones.slice(0, 12).map((n) => (
                      <div
                        key={n.id}
                        className={`notif-item ${!n.leida ? 'unread' : ''}`}
                        style={{ cursor: 'pointer' }}
                        onClick={() => {
                          if (!n.leida) marcarLeida(n.id);
                          setMostrarNotif(false);
                          if (n.solicitudId) navigate(`/solicitudes/${n.solicitudId}`);
                        }}
                      >
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: !n.leida ? 600 : 500, color: 'var(--petrol-900)', lineHeight: 1.35 }}>
                            {n.mensaje}
                          </div>
                          <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                            {n.creadaEn ? new Date(n.creadaEn).toLocaleString('es-EC') : 'Reciente'}
                          </div>
                        </div>
                        {!n.leida && <span className="badge badge-copper">Nueva</span>}
                      </div>
                    ))
                  )}

                  <div style={{ padding: '0.65rem 1rem', textAlign: 'center', borderTop: '1px solid var(--border)' }}>
                    <button
                      type="button"
                      className="auth-link-btn"
                      onClick={() => {
                        setMostrarNotif(false);
                        navigate('/perfil');
                      }}
                    >
                      Ver historial completo en Perfil
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Sesión autenticada */}
            <div
              className="user-session-trigger"
              onClick={() => navigate('/perfil')}
              title="Ir a Mi perfil"
            >
              <div className="user-avatar-sm">{iniciales}</div>
              <div className="user-session-text" style={{ lineHeight: 1.2 }}>
                <div style={{ fontSize: '0.83rem', fontWeight: 700, color: 'var(--petrol-900)' }}>
                  {usuario?.nombre}
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{usuario?.correo}</div>
              </div>
            </div>
          </div>
        </header>

        <main className="content-container">{children}</main>

        <footer className="app-footer">
          <span>SERVIGEST ECUADOR &bull; PLATAFORMA DE GESTIÓN DE SERVICIOS TÉCNICOS</span>
          <span>INGENIERÍA DE PRECISIÓN &bull; AUDITORÍA Y SLA EN TIEMPO REAL</span>
        </footer>
      </div>

      {/* Modal de Confirmación de Cierre de Sesión */}
      {mostrarModalSalir && (
        <div className="modal-backdrop" onClick={() => setMostrarModalSalir(false)}>
          <div className="modal-card" style={{ maxWidth: 410, textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: '999px',
                background: 'var(--copper-soft)',
                color: 'var(--copper-600)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1rem',
              }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
                <line x1="12" y1="2" x2="12" y2="12" />
              </svg>
            </div>
            <h3 style={{ fontSize: '1.22rem', marginBottom: '0.4rem' }}>¿Cerrar sesión?</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '1.4rem' }}>
              Se cerrará tu sesión autenticada en ServiGest Ecuador y volverás a la pantalla de inicio de sesión.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                type="button"
                className="btn btn-outline"
                style={{ flex: 1 }}
                onClick={() => setMostrarModalSalir(false)}
              >
                Cancelar
              </button>
              <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={confirmarLogout}>
                Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      )}
      <ChatAyudaWidget />
    </div>
  );
}
