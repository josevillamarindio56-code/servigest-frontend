// Pantalla 08/14 — Asignación y Reasignación Justificada de Técnico Especialista
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import apiClient, { extraerMensajeError } from '../api/client';

const ESTADOS_ASIGNABLES = ['registrada', 'aprobada', 'asignada', 'en_proceso', 'pendiente_informacion'];

export default function AsignacionPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [solicitudesAbiertas, setSolicitudesAbiertas] = useState([]);
  const [solicitudId, setSolicitudId] = useState(id || '');
  const [solicitud, setSolicitud] = useState(null);
  const [tecnicos, setTecnicos] = useState([]);

  const [tecnicoId, setTecnicoId] = useState('');
  const [justificacion, setJustificacion] = useState('');
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    async function cargarBase() {
      setCargando(true);
      setError('');
      try {
        const [rSolList, rTec] = await Promise.all([
          apiClient.get('/solicitudes?page=1&limit=50'),
          apiClient.get('/tecnicos?activo=true'),
        ]);
        const abiertas = (rSolList.data?.data?.solicitudes || []).filter((s) =>
          ESTADOS_ASIGNABLES.includes(s.estado?.nombre)
        );
        setSolicitudesAbiertas(abiertas);
        setTecnicos(rTec.data?.data || []);

        const objetivoId = id || (abiertas[0] ? String(abiertas[0].id) : '');
        setSolicitudId(objetivoId);
      } catch (err) {
        setError(extraerMensajeError(err));
      } finally {
        setCargando(false);
      }
    }
    cargarBase();
  }, [id]);

  useEffect(() => {
    if (!solicitudId) {
      setSolicitud(null);
      return;
    }
    async function cargarDetalle() {
      try {
        const res = await apiClient.get(`/solicitudes/${solicitudId}`);
        setSolicitud(res.data?.data || null);
      } catch (err) {
        setError(extraerMensajeError(err));
      }
    }
    cargarDetalle();
  }, [solicitudId]);

  const especialidadRequeridaId = solicitud?.categoria?.especialidadId;
  const especialidadRequeridaNombre = solicitud?.categoria?.especialidad?.nombre || 'Según categoría';

  async function confirmarAsignacion(e) {
    e.preventDefault();
    setError('');
    setMensaje('');

    if (!solicitudId) {
      setError('Selecciona una solicitud para asignar.');
      return;
    }
    if (!tecnicoId) {
      setError('Selecciona un técnico de la tabla.');
      return;
    }
    if (!justificacion.trim()) {
      setError('La justificación de asignación o reasignación es obligatoria.');
      return;
    }

    setEnviando(true);
    try {
      await apiClient.post(`/solicitudes/${solicitudId}/asignaciones`, {
        tecnicoId: Number(tecnicoId),
        justificacion: justificacion.trim(),
      });
      setMensaje('Asignación registrada correctamente. Redirigiendo al detalle de la solicitud...');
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
          <div className="page-kicker">Despacho técnico</div>
          <h1 className="page-title">Asignación de técnico</h1>
          <p className="page-subtitle">
            Acceso exclusivo para Administrador y Coordinador. Valida especialidad, disponibilidad y carga máxima en el backend.
          </p>
        </div>
        <Link to={solicitudId ? `/solicitudes/${solicitudId}` : '/solicitudes'} className="btn btn-outline">
          Volver
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {mensaje && <div className="alert alert-success">{mensaje}</div>}

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '0.25rem' }}>Asignar / reasignar técnico</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              {solicitud ? (
                <>
                  Solicitud <strong className="mono">{solicitud.codigo}</strong> &bull; Especialidad requerida:{' '}
                  <strong>{especialidadRequeridaNombre}</strong>
                </>
              ) : (
                'Selecciona una solicitud abierta para asignar un especialista.'
              )}
            </p>
          </div>

          {!id && solicitudesAbiertas.length > 0 && (
            <div style={{ minWidth: 280 }}>
              <label className="form-label">Solicitud a asignar</label>
              <select
                className="form-control"
                value={solicitudId}
                onChange={(e) => {
                  setSolicitudId(e.target.value);
                  setTecnicoId('');
                }}
              >
                {solicitudesAbiertas.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.codigo} — {s.categoria?.nombre} ({s.estado?.nombre})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '1rem 0 1.25rem' }} />

        <h3 className="card-title" style={{ marginBottom: '0.85rem' }}>Técnicos compatibles</h3>

        <div className="table-shell" style={{ marginBottom: '1.25rem' }}>
          <div className="table-responsive">
            <table className="sg-table">
              <thead>
                <tr>
                  <th>Selección</th>
                  <th>Técnico</th>
                  <th>Especialidad</th>
                  <th>Disponibilidad</th>
                  <th>Carga activa</th>
                  <th>Compatibilidad</th>
                </tr>
              </thead>
              <tbody>
                {cargando ? (
                  <tr>
                    <td colSpan="6"><div className="skeleton-line" /></td>
                  </tr>
                ) : tecnicos.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="empty-state">No hay técnicos registrados.</td>
                  </tr>
                ) : (
                  tecnicos.map((t) => {
                    const tieneEsp =
                      !especialidadRequeridaId ||
                      (t.especialidades || []).some((e) => Number(e.id) === Number(especialidadRequeridaId));
                    const tieneCupo = (t.cargaActual ?? 0) < (t.cargaMaxima ?? 5);
                    const esCompatible = tieneEsp && t.disponible && tieneCupo;
                    const seleccionado = String(tecnicoId) === String(t.id);

                    return (
                      <tr
                        key={t.id}
                        className={seleccionado ? 'row-selected' : ''}
                        style={{ cursor: 'pointer' }}
                        onClick={() => setTecnicoId(String(t.id))}
                      >
                        <td>
                          <input
                            type="radio"
                            name="tecnicoSeleccionado"
                            checked={seleccionado}
                            onChange={() => setTecnicoId(String(t.id))}
                          />
                        </td>
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--petrol-900)' }}>{t.usuario?.nombre}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t.usuario?.correo}</div>
                        </td>
                        <td>{(t.especialidades || []).map((e) => e.nombre).join(', ') || 'Sin especialidad'}</td>
                        <td>
                          <span className={`badge ${t.disponible ? 'badge-ok' : 'badge-warn'}`}>
                            {t.disponible ? 'Disponible' : 'No disponible'}
                          </span>
                        </td>
                        <td className="mono" style={{ fontWeight: 600 }}>
                          {t.cargaActual ?? 0} / {t.cargaMaxima ?? 5}
                        </td>
                        <td>
                          <span className={`badge ${esCompatible ? 'badge-ok' : 'badge-danger'}`}>
                            {esCompatible ? 'Validada' : !tieneEsp ? 'Especialidad no coincide' : !t.disponible ? 'No disponible' : 'Carga llena'}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <form onSubmit={confirmarAsignacion}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '1rem', alignItems: 'end' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Justificación obligatoria</label>
              <input
                type="text"
                className="form-control"
                placeholder="Motivo de asignación o reasignación técnica"
                value={justificacion}
                onChange={(e) => setJustificacion(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={enviando || !solicitudId}>
              {enviando ? 'Confirmando...' : 'Confirmar asignación'}
            </button>
          </div>
          <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.65rem' }}>
            Carga y disponibilidad consultadas en tiempo real desde la base de datos.
          </p>
        </form>
      </div>
    </div>
  );
}
