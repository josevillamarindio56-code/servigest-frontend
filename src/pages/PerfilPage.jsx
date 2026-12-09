// Pantalla 14/14 — Perfil del Usuario y Centro de Notificaciones SSE en Tiempo Real
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import apiClient, { extraerMensajeError } from '../api/client';

export default function PerfilPage() {
  const { usuario, recargarPerfil } = useAuth();
  const { notificaciones, noLeidas, estadoSSE, marcarLeida, marcarTodasLeidas } = useNotifications();
  const navigate = useNavigate();

  const [nombre, setNombre] = useState(usuario?.nombre || '');
  const [passwordActual, setPasswordActual] = useState('');
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [editando, setEditando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (usuario?.nombre) setNombre(usuario.nombre);
  }, [usuario?.nombre]);

  const iniciales = (usuario?.nombre || 'SG')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  async function guardarCambios(e) {
    e.preventDefault();
    setMensaje('');
    setError('');
    setGuardando(true);
    try {
      const payload = { nombre: nombre.trim() };
      if (nuevaPassword) {
        payload.passwordActual = passwordActual;
        payload.nuevaPassword = nuevaPassword;
      }
      await apiClient.patch('/auth/perfil', payload);
      await recargarPerfil();
      setPasswordActual('');
      setNuevaPassword('');
      setEditando(false);
      setMensaje('Perfil actualizado correctamente.');
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-kicker">Cuenta y tiempo real</div>
          <h1 className="page-title">Perfil y notificaciones</h1>
          <p className="page-subtitle">
            Perfil institucional para tu rol; bandeja y eventos filtrados por permisos y solicitudes autorizadas.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {mensaje && <div className="alert alert-success">{mensaje}</div>}

      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* Columna izquierda: Mi perfil + Estado SSE + Matriz de eventos */}
        <div>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.1rem' }}>
              <h3 className="card-title" style={{ marginBottom: 0 }}>Mi perfil</h3>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setEditando((v) => !v)}
              >
                {editando ? 'Cancelar edición' : 'Editar datos / clave'}
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
              <div
                style={{
                  width: 60,
                  height: 60,
                  borderRadius: '999px',
                  background: 'var(--petrol-900)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: 'var(--font-display)',
                  fontSize: '1.25rem',
                  fontWeight: 700,
                  flexShrink: 0,
                }}
              >
                {iniciales}
              </div>
              <div>
                <div style={{ fontSize: '1.12rem', fontWeight: 700, color: 'var(--petrol-900)' }}>
                  {usuario?.nombre}
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                  Rol autorizado por backend: <strong>{usuario?.rol}</strong>
                </div>
              </div>
            </div>

            {!editando ? (
              <div>
                <div className="form-group">
                  <label className="form-label">Correo institucional</label>
                  <input type="text" className="form-control" value={usuario?.correo || ''} disabled />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Rol</label>
                  <input
                    type="text"
                    className="form-control"
                    style={{ textTransform: 'capitalize' }}
                    value={usuario?.rol || ''}
                    disabled
                  />
                </div>
              </div>
            ) : (
              <form onSubmit={guardarCambios}>
                <div className="form-group">
                  <label className="form-label">Nombre completo</label>
                  <input
                    type="text"
                    className="form-control"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Contraseña actual (si deseas cambiarla)</label>
                  <input
                    type="password"
                    className="form-control"
                    value={passwordActual}
                    onChange={(e) => setPasswordActual(e.target.value)}
                    placeholder="••••••••"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Nueva contraseña (mín. 6 caracteres)</label>
                  <input
                    type="password"
                    className="form-control"
                    value={nuevaPassword}
                    onChange={(e) => setNuevaPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={guardando}>
                  {guardando ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </form>
            )}
          </div>

          {/* Estado real de conexión SSE (Página 14) */}
          <div className="card">
            <h3 className="card-title">Estado de conexión SSE</h3>
            <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', margin: '0.85rem 0' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.86rem', fontWeight: estadoSSE === 'connected' ? 700 : 400, opacity: estadoSSE === 'connected' ? 1 : 0.45 }}>
                <span className="sse-dot connected" />
                Conectada
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.86rem', fontWeight: estadoSSE === 'reconnecting' ? 700 : 400, opacity: estadoSSE === 'reconnecting' ? 1 : 0.45 }}>
                <span className="sse-dot reconnecting" />
                Reconectando
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.86rem', fontWeight: estadoSSE === 'disconnected' ? 700 : 400, opacity: estadoSSE === 'disconnected' ? 1 : 0.45 }}>
                <span className="sse-dot disconnected" />
                Interrumpida
              </span>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              El estado visible refleja la confirmación real del canal Server-Sent Events (<code className="mono">/api/notificaciones/stream</code>) sin simulación.
            </p>
          </div>

          {/* Matriz de eventos visibles por rol (Página 14) */}
          <div className="card" style={{ marginBottom: 0 }}>
            <h3 className="card-title">Eventos visibles según rol</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '0.75rem', fontSize: '0.84rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
                <strong>Administrador</strong>
                <span style={{ color: 'var(--text-muted)', textAlign: 'right' }}>Eventos generales autorizados</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
                <strong>Coordinador</strong>
                <span style={{ color: 'var(--text-muted)', textAlign: 'right' }}>Nuevas solicitudes, asignaciones, estados y SLA</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
                <strong>Técnico</strong>
                <span style={{ color: 'var(--text-muted)', textAlign: 'right' }}>Asignaciones y cambios de sus solicitudes</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                <strong>Cliente</strong>
                <span style={{ color: 'var(--text-muted)', textAlign: 'right' }}>Avances y cierre de sus propias solicitudes</span>
              </div>
            </div>
          </div>
        </div>

        {/* Columna derecha: Notificaciones recientes (Página 14) */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.6rem' }}>
            <div>
              <h3 className="card-title" style={{ marginBottom: 0 }}>Notificaciones recientes</h3>
              <span className="badge badge-info" style={{ marginTop: '0.35rem' }}>
                {noLeidas} sin leer &bull; {notificaciones.length} en historial
              </span>
            </div>
            {noLeidas > 0 && (
              <button type="button" className="btn btn-outline btn-sm" onClick={marcarTodasLeidas}>
                Marcar todas como leídas
              </button>
            )}
          </div>

          {notificaciones.length === 0 ? (
            <div className="empty-state">
              No tienes notificaciones registradas todavía. Cuando se registre o actualice una solicitud, aparecerá aquí en tiempo real.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {notificaciones.map((n) => (
                <div
                  key={n.id}
                  style={{
                    padding: '0.9rem 1rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border)',
                    borderLeft: !n.leida ? '4px solid var(--copper-500)' : '4px solid var(--border-strong)',
                    background: !n.leida ? '#fdf9f5' : '#ffffff',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '0.85rem',
                    cursor: 'pointer',
                  }}
                  onClick={() => {
                    if (!n.leida) marcarLeida(n.id);
                    if (n.solicitudId) navigate(`/solicitudes/${n.solicitudId}`);
                  }}
                >
                  <div>
                    <div style={{ fontWeight: !n.leida ? 700 : 500, fontSize: '0.88rem', color: 'var(--petrol-900)' }}>
                      {n.mensaje}
                    </div>
                    <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                      {n.tipo?.replace('_', ' ').toUpperCase()} &bull;{' '}
                      {n.creadaEn ? new Date(n.creadaEn).toLocaleString('es-EC') : ''}
                    </div>
                  </div>
                  <span className={`badge ${!n.leida ? 'badge-copper' : 'badge-neutral'}`}>
                    {!n.leida ? 'No leída' : 'Leída'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
