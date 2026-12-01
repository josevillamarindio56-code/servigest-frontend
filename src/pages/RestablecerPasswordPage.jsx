// Pantalla 03/14 — Restablecer Contraseña (Acceso Público)
import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import apiClient, { extraerMensajeError } from '../api/client';
import BrandLogo from '../components/BrandLogo';

export default function RestablecerPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const [token, setToken] = useState(location.state?.token || '');
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  function calcularFortaleza(pwd) {
    if (!pwd) return { nivel: 0, texto: 'Sin ingresar', color: '#cfcbbd' };
    let puntos = 0;
    if (pwd.length >= 6) puntos += 1;
    if (pwd.length >= 8) puntos += 1;
    if (/[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) puntos += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) puntos += 1;
    if (puntos <= 1) return { nivel: 30, texto: 'Débil', color: '#b91c1c' };
    if (puntos === 2) return { nivel: 62, texto: 'Media', color: '#b45309' };
    return { nivel: 100, texto: 'Fuerte', color: '#166534' };
  }

  const fortaleza = calcularFortaleza(nuevaPassword);

  async function manejarSubmit(e) {
    e.preventDefault();
    setError('');
    setMensaje('');

    if (!token.trim()) {
      setError('El token de recuperación es obligatorio.');
      return;
    }
    if (nuevaPassword.length < 6) {
      setError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (nuevaPassword !== confirmarPassword) {
      setError('Las contraseñas ingresadas no coinciden.');
      return;
    }

    setEnviando(true);
    try {
      const res = await apiClient.post('/auth/restablecer', {
        token: token.trim(),
        nuevaPassword,
      });
      setMensaje(res.data?.data?.mensaje || 'Contraseña actualizada correctamente.');
      setTimeout(() => navigate('/login'), 1800);
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="public-page-shell">
      <header className="public-topbar">
        <Link to="/login" title="Volver al inicio de sesión" style={{ display: 'inline-block' }}>
          <BrandLogo variant="light" height={34} />
        </Link>
        <span className="public-pill">Acceso público</span>
      </header>

      <main className="public-page-body">
        <div className="auth-card" style={{ maxWidth: 500 }}>
          <div className="auth-card-logo">
            <BrandLogo variant="light" height={42} />
          </div>

          <h1 className="auth-card-title">Restablecer contraseña</h1>
          <p className="auth-card-subtitle">
            Introduce el token recibido y define una nueva contraseña para tu cuenta.
          </p>

          {error && <div className="alert alert-error">{error}</div>}
          {mensaje && <div className="alert alert-success">{mensaje}</div>}

          <form onSubmit={manejarSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="res-token">
                Token de recuperación
              </label>
              <input
                id="res-token"
                type="text"
                className="form-control mono"
                placeholder="Código recibido por correo"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="res-pass">
                Nueva contraseña
              </label>
              <input
                id="res-pass"
                type="password"
                className="form-control"
                placeholder="••••••••••"
                value={nuevaPassword}
                onChange={(e) => setNuevaPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="res-confirm">
                Confirmar contraseña
              </label>
              <input
                id="res-confirm"
                type="password"
                className="form-control"
                placeholder="••••••••••"
                value={confirmarPassword}
                onChange={(e) => setConfirmarPassword(e.target.value)}
                required
              />
            </div>

            {nuevaPassword && (
              <div style={{ marginBottom: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', marginBottom: '0.3rem' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Fortaleza estimada</span>
                  <strong style={{ color: fortaleza.color }}>{fortaleza.texto}</strong>
                </div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${fortaleza.nivel}%`, background: fortaleza.color }} />
                </div>
              </div>
            )}

            <div className="info-callout">
              Requisitos: longitud mínima de 6 caracteres y combinación segura según la política configurada por el sistema.
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '0.76rem 1rem' }}
              disabled={enviando}
            >
              {enviando ? 'Actualizando...' : 'Actualizar contraseña'}
            </button>
          </form>

          <div className="auth-link-center">
            <Link to="/login" className="auth-link-btn">
              Volver al inicio de sesión
            </Link>
          </div>
        </div>
      </main>

      <footer className="public-footer">SERVIGEST ECUADOR &bull; ACCESO PÚBLICO</footer>
    </div>
  );
}
