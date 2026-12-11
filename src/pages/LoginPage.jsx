// Pantalla 01/14 — Inicio de Sesión con Banner Oficial y Logotipo ServiGest Ecuador
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { extraerMensajeError } from '../api/client';
import BrandLogo from '../components/BrandLogo';
import loginBanner from '../assets/login-banner.jpg';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [mostrarPass, setMostrarPass] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function manejarSubmit(e) {
    e.preventDefault();
    setError('');
    if (!correo.trim() || !password.trim()) {
      setError('Ingresa tu correo institucional y contraseña.');
      return;
    }
    setEnviando(true);
    try {
      await login(correo.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="login-split-root">
      {/* Apartado izquierdo: Banner Oficial con Técnico, Logotipo y Curvas Naranja/Verde */}
      <section
        className="login-banner-panel"
        style={{ backgroundImage: `url(${loginBanner})` }}
        aria-label="Presentación ServiGest Ecuador"
      >
        <div className="login-banner-inner">
          <div className="login-banner-logo">
            <BrandLogo variant="dark" height={54} />
          </div>

          <div className="login-banner-hero">
            <h1 className="login-banner-title">
              Operaciones técnicas
              <span className="accent">con trazabilidad real.</span>
            </h1>

            <div className="login-banner-divider" />

            <p className="login-banner-desc">
              Gestión integral de solicitudes, asignación de recursos y seguimiento de SLA para empresas.
            </p>

            <ul className="login-banner-features">
              <li>
                <span className="login-feature-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                  </svg>
                </span>
                <span>Control operativo por especialidad</span>
              </li>

              <li>
                <span className="login-feature-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <polyline points="9 12 11 14 15 10" />
                  </svg>
                </span>
                <span>Seguimiento de acuerdos de servicio</span>
              </li>

              <li>
                <span className="login-feature-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                    <polyline points="17 6 23 6 23 12" />
                  </svg>
                </span>
                <span>Trazabilidad de cada intervención</span>
              </li>
            </ul>
          </div>

          <div className="login-banner-footer">
            <span>CLIMATIZACIÓN</span>
            <span className="login-spec-dot" />
            <span>ELECTRICIDAD</span>
            <span className="login-spec-dot" />
            <span>REDES</span>
            <span className="login-spec-dot" />
            <span>SEGURIDAD</span>
          </div>
        </div>
      </section>

      {/* Apartado derecho: Formulario limpio de autenticación */}
      <main className="login-form-panel">
        <div className="auth-card">
          <div className="auth-card-logo">
            <BrandLogo variant="light" height={46} />
          </div>

          <h2 className="auth-card-title">Iniciar sesión</h2>
          <p className="auth-card-subtitle">Ingresa tus credenciales institucionales.</p>

          {error && (
            <div className="alert alert-error" role="alert">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0, marginTop: 1 }}>
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={manejarSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="login-correo">
                Correo institucional
              </label>
              <input
                id="login-correo"
                type="email"
                className="form-control"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="nombre@empresa.com"
                autoComplete="username"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-password">
                Contraseña
              </label>
              <div className="input-icon-wrap">
                <input
                  id="login-password"
                  type={mostrarPass ? 'text' : 'password'}
                  className="form-control has-right"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="input-icon-right"
                  onClick={() => setMostrarPass((v) => !v)}
                  aria-label="Mostrar u ocultar contraseña"
                >
                  {mostrarPass ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <p className="auth-helper-note">El rol se obtiene automáticamente tras autenticar.</p>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '0.78rem 1rem', fontSize: '0.93rem' }}
              disabled={enviando}
            >
              {enviando ? 'Verificando credenciales...' : 'Iniciar sesión'}
            </button>
          </form>

          <div style={{ marginTop: '0.75rem' }}>
            <Link
              to="/registro"
              className="btn btn-outline"
              style={{ width: '100%', padding: '0.72rem 1rem', fontSize: '0.9rem', justifyContent: 'center', textDecoration: 'none' }}
            >
              Crear cuenta de cliente
            </Link>
          </div>

          <div className="auth-link-center">
            <Link to="/recuperar" className="auth-link-btn">
              ¿Olvidaste tu contraseña?
            </Link>
          </div>

          <div className="auth-flow-caption">
            Autenticar &rarr; Obtener rol &rarr; Redirigir al panel autorizado
          </div>
        </div>

        <p className="auth-copyright">&copy; ServiGest Ecuador</p>
      </main>
    </div>
  );
}
