// Pantalla 02/14 — Recuperar Contraseña (Acceso Público)
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import apiClient, { extraerMensajeError } from '../api/client';
import BrandLogo from '../components/BrandLogo';

export default function RecuperarPasswordPage() {
  const navigate = useNavigate();
  const [correo, setCorreo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [tokenGenerado, setTokenGenerado] = useState('');

  async function manejarSubmit(e) {
    e.preventDefault();
    setError('');
    setMensaje('');
    setTokenGenerado('');
    if (!correo.trim()) {
      setError('Ingresa tu correo institucional.');
      return;
    }
    setEnviando(true);
    try {
      const res = await apiClient.post('/auth/recuperar', { correo: correo.trim() });
      const data = res.data?.data || {};
      setMensaje(
        data.mensaje ||
          'Si el correo está registrado, recibirás un mensaje con los pasos para recuperar el acceso.'
      );
      if (data.tokenRecuperacion) {
        setTokenGenerado(data.tokenRecuperacion);
      }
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

          <h1 className="auth-card-title">Recuperar contraseña</h1>
          <p className="auth-card-subtitle">
            Indica tu correo institucional. Si existe una cuenta asociada, enviaremos instrucciones para continuar.
          </p>

          {error && <div className="alert alert-error">{error}</div>}
          {mensaje && (
            <div className="alert alert-success" style={{ flexDirection: 'column', gap: '0.45rem' }}>
              <span>{mensaje}</span>
              {tokenGenerado && (
                <div style={{ width: '100%', marginTop: '0.25rem' }}>
                  <div style={{ fontSize: '0.76rem', color: '#166534', marginBottom: '0.35rem' }}>
                    Token temporal (entorno de pruebas): <strong className="mono">{tokenGenerado}</strong>
                  </div>
                  <button
                    type="button"
                    className="btn btn-petrol btn-sm"
                    onClick={() => navigate('/restablecer', { state: { token: tokenGenerado } })}
                  >
                    Continuar a restablecer contraseña
                  </button>
                </div>
              )}
            </div>
          )}

          <form onSubmit={manejarSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="rec-correo">
                Correo institucional
              </label>
              <input
                id="rec-correo"
                type="email"
                className="form-control"
                placeholder="usuario@empresa.com"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                required
              />
            </div>

            <div className="info-callout">
              Si el correo está registrado, recibirás un mensaje con los pasos para recuperar el acceso.
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '0.76rem 1rem' }}
              disabled={enviando}
            >
              {enviando ? 'Enviando instrucciones...' : 'Enviar instrucciones'}
            </button>
          </form>

          <div className="auth-link-center" style={{ display: 'flex', justifyContent: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
            <Link to="/login" className="auth-link-btn">
              Volver al inicio de sesión
            </Link>
            <Link to="/restablecer" className="auth-link-btn" style={{ color: 'var(--text-muted)' }}>
              Ya tengo un token
            </Link>
          </div>
        </div>
      </main>

      <footer className="public-footer">SERVIGEST ECUADOR &bull; ACCESO PÚBLICO</footer>
    </div>
  );
}
