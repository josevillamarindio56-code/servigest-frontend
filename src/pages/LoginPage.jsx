// Pantalla de Inicio de Sesión y Recuperación de Contraseña (I3 - Rubén García & I1 - José Villamar)
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import apiClient, { extraerMensajeError } from '../api/client';

const CUENTAS_DEMO = [
  { etiqueta: 'Administrador (José)', correo: 'admin@servigest.test', rol: 'administrador' },
  { etiqueta: 'Coordinador (Carla)', correo: 'coordinador@servigest.test', rol: 'coordinador' },
  { etiqueta: 'Técnico (Luis)', correo: 'tecnico@servigest.test', rol: 'tecnico' },
  { etiqueta: 'Cliente 1 (Ana)', correo: 'cliente@servigest.test', rol: 'cliente' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [correo, setCorreo] = useState('admin@servigest.test');
  const [password, setPassword] = useState('123456');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  // Estado para modal de recuperación de contraseña
  const [modoRecuperar, setModoRecuperar] = useState(false);
  const [correoRec, setCorreoRec] = useState('');
  const [tokenRec, setTokenRec] = useState('');
  const [nuevaPass, setNuevaPass] = useState('');
  const [mensajeRec, setMensajeRec] = useState('');
  const [errorRec, setErrorRec] = useState('');

  async function manejarSubmit(e) {
    e.preventDefault();
    setError('');
    if (!correo.trim() || !password.trim()) {
      setError('Por favor ingresa tu correo y contraseña.');
      return;
    }
    setEnviando(true);
    try {
      await login(correo.trim(), password);
      navigate('/');
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setEnviando(false);
    }
  }

  async function solicitarToken(e) {
    e.preventDefault();
    setErrorRec('');
    setMensajeRec('');
    try {
      const res = await apiClient.post('/auth/recuperar', { correo: correoRec });
      const data = res.data?.data || {};
      setMensajeRec(data.mensaje || 'Solicitud enviada.');
      if (data.tokenRecuperacion) {
        setTokenRec(data.tokenRecuperacion);
      }
    } catch (err) {
      setErrorRec(extraerMensajeError(err));
    }
  }

  async function restablecerClave(e) {
    e.preventDefault();
    setErrorRec('');
    setMensajeRec('');
    try {
      const res = await apiClient.post('/auth/restablecer', {
        token: tokenRec,
        nuevaPassword: nuevaPass,
      });
      setMensajeRec(res.data?.data?.mensaje || 'Contraseña actualizada. Ya puedes iniciar sesión.');
    } catch (err) {
      setErrorRec(extraerMensajeError(err));
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem', background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)' }}>
      <div className="card" style={{ maxWidth: 460, width: '100%', padding: '2rem', marginBottom: 0 }}>
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <h1 style={{ fontSize: '1.6rem', color: '#0f172a' }}>ServiGest Ecuador</h1>
          <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
            Plataforma de Gestión de Servicios Técnicos
          </p>
        </div>

        {!modoRecuperar ? (
          <>
            {error && <div className="alert alert-error">{error}</div>}

            <form onSubmit={manejarSubmit}>
              <div className="form-group">
                <label className="form-label">Correo electrónico</label>
                <input
                  type="email"
                  className="form-control"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  placeholder="usuario@servigest.test"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Contraseña</label>
                <input
                  type="password"
                  className="form-control"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }} disabled={enviando}>
                {enviando ? 'Verificando credenciales...' : 'Iniciar Sesión'}
              </button>
            </form>

            <div style={{ marginTop: '1rem', textAlign: 'center' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setModoRecuperar(true);
                  setCorreoRec(correo);
                }}
              >
                ¿Olvidaste tu contraseña?
              </button>
            </div>

            <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748b', marginBottom: '0.6rem', textTransform: 'uppercase' }}>
                Acceso rápido de prueba (4 roles — clave: 123456)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                {CUENTAS_DEMO.map((c) => (
                  <button
                    key={c.correo}
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setCorreo(c.correo);
                      setPassword('123456');
                    }}
                  >
                    {c.etiqueta}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div>
            <h3 style={{ marginBottom: '0.75rem' }}>Recuperación de Contraseña</h3>
            {errorRec && <div className="alert alert-error">{errorRec}</div>}
            {mensajeRec && <div className="alert alert-success">{mensajeRec}</div>}

            <form onSubmit={solicitarToken} style={{ marginBottom: '1.25rem' }}>
              <div className="form-group">
                <label className="form-label">1. Correo registrado</label>
                <input
                  type="email"
                  className="form-control"
                  value={correoRec}
                  onChange={(e) => setCorreoRec(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-outline btn-sm">
                Generar token de recuperación
              </button>
            </form>

            <form onSubmit={restablecerClave}>
              <div className="form-group">
                <label className="form-label">2. Token de restablecimiento</label>
                <input
                  type="text"
                  className="form-control"
                  value={tokenRec}
                  onChange={(e) => setTokenRec(e.target.value)}
                  placeholder="Pega aquí el token recibido"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">3. Nueva contraseña (mín. 6 caracteres)</label>
                <input
                  type="password"
                  className="form-control"
                  value={nuevaPass}
                  onChange={(e) => setNuevaPass(e.target.value)}
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="submit" className="btn btn-primary btn-sm">
                  Cambiar contraseña
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setModoRecuperar(false)}>
                  Volver al login
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
