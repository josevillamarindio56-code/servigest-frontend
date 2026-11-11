// Layout principal responsivo con navegación adaptada según el rol (I3 - Rubén García)
import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout({ children }) {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();

  const rol = usuario?.rol || '';
  const puedeVerCatalogos = ['administrador', 'coordinador'].includes(rol);

  async function manejarLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">ServiGest Ecuador</div>
        <div className="sidebar-subtitle">Gestión de Servicios Técnicos</div>

        <nav className="nav-links">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span>📊</span> Panel Principal
          </NavLink>

          <NavLink to="/solicitudes" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span>🛠️</span> Solicitudes
          </NavLink>

          {puedeVerCatalogos && (
            <NavLink to="/catalogos" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span>🗂️</span> Catálogos y Directorio
            </NavLink>
          )}

          <NavLink to="/perfil" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span>👤</span> Mi Perfil
          </NavLink>
        </nav>

        <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid #1e293b', fontSize: '0.8rem', color: '#94a3b8' }}>
          Rol activo: <strong style={{ color: '#fff', textTransform: 'capitalize' }}>{rol}</strong>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div>
            <strong>{usuario?.nombre}</strong>{' '}
            <span style={{ color: '#64748b', fontSize: '0.88rem' }}>({usuario?.correo})</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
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
