// Pantalla 09/14 — Bandeja de Evaluación de Peticiones de Reapertura + Reapertura Directa Autorizada
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import apiClient, { extraerMensajeError } from '../api/client';

export default function ReaperturaPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [tab, setTab] = useState(id ? 'directa' : 'peticiones');

  // Peticiones de clientes
  const [peticiones, setPeticiones] = useState([]);
  const [filtroEstadoPet, setFiltroEstadoPet] = useState('pendiente');
  const [peticionEval, setPeticionEval] = useState(null);
  const [decisionEval, setDecisionEval] = useState('aprobar');
  const [justificacionEval, setJustificacionEval] = useState('');

  // Reapertura directa de solicitud cerrada
  const [cerradas, setCerradas] = useState([]);
  const [solicitudId, setSolicitudId] = useState(id || '');
  const [codigoMostrado, setCodigoMostrado] = useState('');
  const [comentario, setComentario] = useState('');

  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  async function cargarDatos() {
    setCargando(true);
    setError('');
    try {
      const qs = filtroEstadoPet ? `?estado=${filtroEstadoPet}` : '';
      const [rPet, rCerr] = await Promise.all([
        apiClient.get(`/reaperturas/peticiones${qs}`),
        id
          ? apiClient.get(`/solicitudes/${id}`)
          : apiClient.get('/solicitudes?estado=cerrada&page=1&limit=50'),
      ]);

      setPeticiones(rPet.data?.data || []);

      if (id) {
        const s = rCerr.data?.data;
        if (s) {
          setSolicitudId(String(s.id));
          setCodigoMostrado(s.codigo);
        }
      } else {
        const lista = rCerr.data?.data?.solicitudes || [];
        setCerradas(lista);
        if (lista[0] && !solicitudId) {
          setSolicitudId(String(lista[0].id));
          setCodigoMostrado(lista[0].codigo);
        }
      }
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarDatos();
  }, [id, filtroEstadoPet]);

  async function confirmarEvaluacion(e) {
    e.preventDefault();
    if (!peticionEval) return;
    setError('');
    setMensaje('');
    if (!justificacionEval.trim()) {
      setError('La justificación es obligatoria para aprobar o rechazar la petición.');
      return;
    }
    setEnviando(true);
    try {
      await apiClient.patch(`/reaperturas/peticiones/${peticionEval.id}/evaluar`, {
        decision: decisionEval,
        justificacion: justificacionEval.trim(),
      });
      setMensaje(
        decisionEval === 'aprobar'
          ? 'Petición aprobada: la solicitud volvió a estado En proceso y se notificó al Cliente y al Técnico.'
          : 'Petición rechazada: la solicitud conservó su estado y el motivo quedó registrado en auditoría.'
      );
      setPeticionEval(null);
      setJustificacionEval('');
      await cargarDatos();
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setEnviando(false);
    }
  }

  async function manejarReaperturaDirecta(e) {
    e.preventDefault();
    setError('');
    setMensaje('');

    if (!solicitudId) {
      setError('No existe una solicitud cerrada seleccionada para reabrir.');
      return;
    }
    if (!comentario.trim()) {
      setError('El motivo de reapertura es obligatorio para el registro de auditoría.');
      return;
    }

    setEnviando(true);
    try {
      await apiClient.post(`/solicitudes/${solicitudId}/reabrir`, {
        comentario: comentario.trim(),
      });
      setMensaje('Solicitud reabierta en estado EN PROCESO y registrada en auditoría.');
      setTimeout(() => navigate(`/solicitudes/${solicitudId}`), 1100);
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-kicker">Acción auditada</div>
          <h1 className="page-title">Reapertura de solicitudes</h1>
          <p className="page-subtitle">
            Evaluación de peticiones enviadas por Clientes y reapertura autorizada para Administrador y Coordinador.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'peticiones' ? 'btn-petrol' : 'btn-outline'}`}
            onClick={() => setTab('peticiones')}
          >
            Peticiones de clientes ({peticiones.length})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'directa' ? 'btn-petrol' : 'btn-outline'}`}
            onClick={() => setTab('directa')}
          >
            Reapertura directa
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {mensaje && <div className="alert alert-success">{mensaje}</div>}

      {tab === 'peticiones' ? (
        <div>
          <div className="card" style={{ padding: '0.9rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              {[
                { key: 'pendiente', label: 'Pendientes de revisión' },
                { key: 'aprobada', label: 'Aprobadas' },
                { key: 'rechazada', label: 'Rechazadas' },
                { key: '', label: 'Todas' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  className={`btn btn-sm ${filtroEstadoPet === opt.key ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setFiltroEstadoPet(opt.key)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              {peticiones.length} registro(s)
            </span>
          </div>

          <div className="table-shell">
            <div className="table-responsive">
              <table className="sg-table">
                <thead>
                  <tr>
                    <th>Solicitud</th>
                    <th>Cliente / Solicitante</th>
                    <th>Motivo y detalle</th>
                    <th>Estado</th>
                    <th>Fecha</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {cargando ? (
                    <tr>
                      <td colSpan="6"><div className="skeleton-line" /></td>
                    </tr>
                  ) : peticiones.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="empty-state">
                        No hay peticiones de reapertura en esta vista.
                      </td>
                    </tr>
                  ) : (
                    peticiones.map((pet) => {
                      const badgeCls =
                        pet.estado === 'aprobada'
                          ? 'badge-ok'
                          : pet.estado === 'rechazada'
                          ? 'badge-danger'
                          : 'badge-warn';
                      return (
                        <tr key={pet.id}>
                          <td>
                            <Link
                              to={`/solicitudes/${pet.solicitudId}`}
                              className="mono"
                              style={{ fontWeight: 700, color: 'var(--petrol-900)', textDecoration: 'none' }}
                            >
                              {pet.solicitud?.codigo || `#${pet.solicitudId}`}
                            </Link>
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                              Estado actual: {pet.solicitud?.estado?.nombre}
                            </div>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{pet.solicitud?.cliente?.razonSocial}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {pet.solicitadaPor?.nombre}
                            </div>
                          </td>
                          <td style={{ maxWidth: 320 }}>
                            <div style={{ fontWeight: 700, color: 'var(--petrol-900)' }}>{pet.motivo}</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{pet.descripcion}</div>
                            {pet.justificacionEvaluacion && (
                              <div style={{ fontSize: '0.76rem', color: 'var(--petrol-600)', marginTop: '0.25rem' }}>
                                Resolución: {pet.justificacionEvaluacion}
                              </div>
                            )}
                          </td>
                          <td>
                            <span className={`badge ${badgeCls}`} style={{ textTransform: 'capitalize' }}>
                              {pet.estado}
                            </span>
                          </td>
                          <td className="mono" style={{ fontSize: '0.76rem' }}>
                            {pet.creadaEn ? new Date(pet.creadaEn).toLocaleString('es-EC') : ''}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                              <Link to={`/solicitudes/${pet.solicitudId}`} className="btn btn-outline btn-sm">
                                Ver orden
                              </Link>
                              {pet.estado === 'pendiente' && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-petrol btn-sm"
                                    onClick={() => {
                                      setPeticionEval(pet);
                                      setDecisionEval('aprobar');
                                      setJustificacionEval('');
                                    }}
                                  >
                                    Aprobar
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-danger btn-sm"
                                    onClick={() => {
                                      setPeticionEval(pet);
                                      setDecisionEval('rechazar');
                                      setJustificacionEval('');
                                    }}
                                  >
                                    Rechazar
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="card" style={{ maxWidth: 620, margin: '1rem auto 0', padding: '2rem 2.25rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
            <h2 style={{ fontSize: '1.45rem', marginBottom: '0.55rem' }}>Reabrir solicitud cerrada</h2>
            <span className="badge badge-copper">Acción restringida</span>
          </div>

          <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: '1.35rem', lineHeight: 1.55 }}>
            La solicitud volverá al estado <strong>En proceso</strong> según la regla de negocio (Regla 4). La acción y el motivo quedarán registrados de forma inalterable en el historial de auditoría.
          </p>

          <form onSubmit={manejarReaperturaDirecta}>
            <div className="form-group">
              <label className="form-label">Código de solicitud</label>
              {id ? (
                <input type="text" className="form-control mono" value={codigoMostrado || `ID #${id}`} disabled />
              ) : cerradas.length === 0 ? (
                <input type="text" className="form-control" value="No hay solicitudes cerradas disponibles" disabled />
              ) : (
                <select
                  className="form-control mono"
                  value={solicitudId}
                  onChange={(e) => {
                    setSolicitudId(e.target.value);
                    const found = cerradas.find((c) => String(c.id) === e.target.value);
                    setCodigoMostrado(found?.codigo || '');
                  }}
                >
                  {cerradas.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.codigo} — {c.cliente?.razonSocial} ({c.categoria?.nombre})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Motivo de reapertura *</label>
              <textarea
                className="form-control"
                rows="4"
                placeholder="Describe el motivo de la reapertura y la nueva intervención técnica requerida."
                value={comentario}
                onChange={(e) => setComentario(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.25rem' }}>
              <Link to={solicitudId ? `/solicitudes/${solicitudId}` : '/solicitudes'} className="btn btn-outline">
                Cancelar
              </Link>
              <button type="submit" className="btn btn-primary" disabled={enviando || !solicitudId}>
                {enviando ? 'Procesando...' : 'Solicitar reapertura'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal de Evaluación (Aprobar / Rechazar) */}
      {peticionEval && (
        <div className="modal-backdrop" onClick={() => setPeticionEval(null)}>
          <div className="modal-card" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '0.4rem' }}>
              {decisionEval === 'aprobar' ? 'Aprobar petición de reapertura' : 'Rechazar petición de reapertura'}
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
              Solicitud <strong className="mono">{peticionEval.solicitud?.codigo}</strong> — Motivo del cliente:{' '}
              <strong>{peticionEval.motivo}</strong>
            </p>
            <form onSubmit={confirmarEvaluacion}>
              <div className="form-group">
                <label className="form-label">Justificación obligatoria de la decisión *</label>
                <textarea
                  className="form-control"
                  rows="3"
                  placeholder={
                    decisionEval === 'aprobar'
                      ? 'Ej. Se verifica reincidencia dentro de garantía; se habilita nueva intervención técnica.'
                      : 'Ej. El reporte corresponde a un equipo distinto que requiere registrar una nueva solicitud.'
                  }
                  value={justificacionEval}
                  onChange={(e) => setJustificacionEval(e.target.value)}
                  required
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setPeticionEval(null)}>
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`btn ${decisionEval === 'aprobar' ? 'btn-petrol' : 'btn-danger'}`}
                  disabled={enviando}
                >
                  {enviando
                    ? 'Registrando...'
                    : decisionEval === 'aprobar'
                    ? 'Confirmar aprobación'
                    : 'Confirmar rechazo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
