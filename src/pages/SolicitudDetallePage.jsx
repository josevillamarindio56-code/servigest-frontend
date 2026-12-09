// Pantalla 07/14 — Detalle de Solicitud, Bloqueo SLA, Visor Modal de Evidencias,
// Peticiones de Reapertura del Cliente y Línea de Tiempo de Auditoría
import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import apiClient, { extraerMensajeError } from '../api/client';
import { formatearSlaBadge } from '../utils/formatSla';

const TRANSICIONES_POR_ESTADO = {
  registrada: ['aprobada', 'asignada', 'cancelada'],
  aprobada: ['asignada', 'cancelada'],
  asignada: ['en_proceso', 'pendiente_informacion', 'cancelada'],
  en_proceso: ['pendiente_informacion', 'resuelta', 'cancelada'],
  pendiente_informacion: ['en_proceso', 'cancelada'],
  resuelta: ['cerrada', 'en_proceso'],
  cerrada: [],
  cancelada: [],
};

const HITOS_STEPPER = [
  { key: 'registrada', label: 'Registrada' },
  { key: 'aprobada', label: 'Aprobada' },
  { key: 'asignada', label: 'Asignada' },
  { key: 'en_proceso', label: 'En proceso' },
  { key: 'resuelta', label: 'Resuelta' },
  { key: 'cerrada', label: 'Cerrada' },
];

export default function SolicitudDetallePage() {
  const { id } = useParams();
  const { usuario } = useAuth();
  const rol = String(usuario?.rol || '').toLowerCase();
  const esAutorizador = ['administrador', 'coordinador'].includes(rol);
  const esTecnico = rol === 'tecnico';
  const esCliente = rol === 'cliente';

  const [solicitud, setSolicitud] = useState(null);
  const [historial, setHistorial] = useState([]);
  const [asignaciones, setAsignaciones] = useState([]);
  const [adjuntos, setAdjuntos] = useState([]);
  const [peticiones, setPeticiones] = useState([]);

  // Transiciones
  const [estadoNuevo, setEstadoNuevo] = useState('');
  const [resolucion, setResolucion] = useState('');
  const [comentario, setComentario] = useState('');
  const [subiendo, setSubiendo] = useState(false);

  // Autorización de continuidad SLA (Admin / Coordinador)
  const [justificacionCont, setJustificacionCont] = useState('');
  const [horasExtension, setHorasExtension] = useState('');
  const [autorizandoCont, setAutorizandoCont] = useState(false);

  // Petición de reapertura por Cliente
  const [motivoReap, setMotivoReap] = useState('');
  const [descReap, setDescReap] = useState('');
  const [archivoReap, setArchivoReap] = useState(null);
  const [enviandoPeticion, setEnviandoPeticion] = useState(false);

  // Evaluación de petición (Admin / Coordinador)
  const [evalJustificacion, setEvalJustificacion] = useState({});
  const [evaluandoId, setEvaluandoId] = useState(null);

  // Visor Modal Flotante de Evidencia (sin descarga automática)
  const [visor, setVisor] = useState(null); // { adj, blobUrl, tipoMime, textoContenido }
  const [cargandoVisor, setCargandoVisor] = useState(false);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [estadoSecciones, setEstadoSecciones] = useState({
    asignaciones: { tipo: 'ok', mensaje: '' },
    adjuntos: { tipo: 'ok', mensaje: '' },
    peticiones: { tipo: 'ok', mensaje: '' },
  });

  function clasificarErrorSeccion(err, etiqueta) {
    const status = err?.response?.status;
    const texto = extraerMensajeError(err);
    if (status === 403 || status === 404) {
      return { tipo: 'restringido', mensaje: `Acceso restringido para ${etiqueta}: ${texto}` };
    }
    return { tipo: 'error', mensaje: `No se pudo cargar ${etiqueta}: ${texto}` };
  }

  async function cargarTodo() {
    setCargando(true);
    setError('');
    try {
      const [rSol, rHist] = await Promise.all([
        apiClient.get(`/solicitudes/${id}`),
        apiClient.get(`/solicitudes/${id}/historial`),
      ]);
      const sol = rSol.data?.data;
      setSolicitud(sol);
      setHistorial(rHist.data?.data || []);
      if (sol?.resolucion) setResolucion(sol.resolucion);

      const [resAsig, resAdj, resPet] = await Promise.allSettled([
        apiClient.get(`/solicitudes/${id}/asignaciones`),
        apiClient.get(`/solicitudes/${id}/adjuntos`),
        apiClient.get(`/solicitudes/${id}/peticiones-reapertura`),
      ]);

      const nuevosEstados = {
        asignaciones: { tipo: 'ok', mensaje: '' },
        adjuntos: { tipo: 'ok', mensaje: '' },
        peticiones: { tipo: 'ok', mensaje: '' },
      };

      if (resAsig.status === 'fulfilled') {
        setAsignaciones(resAsig.value.data?.data || []);
      } else {
        setAsignaciones([]);
        nuevosEstados.asignaciones = clasificarErrorSeccion(resAsig.reason, 'asignaciones');
      }

      if (resAdj.status === 'fulfilled') {
        setAdjuntos(resAdj.value.data?.data || []);
      } else {
        setAdjuntos([]);
        nuevosEstados.adjuntos = clasificarErrorSeccion(resAdj.reason, 'evidencias adjuntas');
      }

      if (resPet.status === 'fulfilled') {
        setPeticiones(resPet.value.data?.data || []);
      } else {
        setPeticiones([]);
        nuevosEstados.peticiones = clasificarErrorSeccion(resPet.reason, 'peticiones de reapertura');
      }

      setEstadoSecciones(nuevosEstados);
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarTodo();
  }, [id]);

  // Limpiar blob URL al cerrar el visor o desmontar
  useEffect(() => {
    return () => {
      if (visor?.blobUrl) URL.revokeObjectURL(visor.blobUrl);
    };
  }, [visor]);

  function cerrarVisor() {
    if (visor?.blobUrl) URL.revokeObjectURL(visor.blobUrl);
    setVisor(null);
  }

  async function abrirVisorAdjunto(adj) {
    setError('');
    setCargandoVisor(true);
    try {
      const res = await apiClient.get(`/adjuntos/${adj.id}`, { responseType: 'blob' });
      const tipoMime = adj.tipoMime || res.data?.type || 'application/octet-stream';
      const blob = new Blob([res.data], { type: tipoMime });
      const blobUrl = URL.createObjectURL(blob);
      let textoContenido = null;
      if (tipoMime.startsWith('text/')) {
        textoContenido = await blob.text();
      }
      setVisor({ adj, blobUrl, tipoMime, textoContenido });
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setCargandoVisor(false);
    }
  }

  function descargarDesdeVisor() {
    if (!visor) return;
    const link = document.createElement('a');
    link.href = visor.blobUrl;
    link.download = visor.adj.nombreArchivo || 'evidencia';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  async function manejarCambioEstado(e) {
    e.preventDefault();
    setError('');
    setMensaje('');
    if (!estadoNuevo) return;

    try {
      await apiClient.patch(`/solicitudes/${id}/estado`, {
        estadoNuevo,
        resolucion: resolucion.trim() || undefined,
        comentario: comentario.trim() || undefined,
      });
      setEstadoNuevo('');
      setComentario('');
      setMensaje(`Transición a "${estadoNuevo.replace('_', ' ')}" registrada en auditoría.`);
      await cargarTodo();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  async function manejarAutorizarContinuidad(e) {
    e.preventDefault();
    setError('');
    setMensaje('');
    if (!justificacionCont.trim()) {
      setError('Debes ingresar una justificación obligatoria para autorizar la continuidad.');
      return;
    }
    setAutorizandoCont(true);
    try {
      await apiClient.post(`/solicitudes/${id}/autorizar-continuidad`, {
        justificacion: justificacionCont.trim(),
        horasExtension: horasExtension ? Number(horasExtension) : undefined,
      });
      setJustificacionCont('');
      setHorasExtension('');
      setMensaje('Continuidad operativa autorizada y registrada en auditoría. Flujo habilitado.');
      await cargarTodo();
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setAutorizandoCont(false);
    }
  }

  async function manejarEnviarPeticionReapertura(e) {
    e.preventDefault();
    setError('');
    setMensaje('');
    if (!motivoReap.trim() || !descReap.trim()) {
      setError('El motivo y la descripción del problema son obligatorios.');
      return;
    }
    setEnviandoPeticion(true);
    try {
      await apiClient.post(`/solicitudes/${id}/peticiones-reapertura`, {
        motivo: motivoReap.trim(),
        descripcion: descReap.trim(),
      });
      if (archivoReap) {
        const fd = new FormData();
        fd.append('archivo', archivoReap);
        await apiClient.post(`/solicitudes/${id}/adjuntos`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
      setMotivoReap('');
      setDescReap('');
      setArchivoReap(null);
      setMensaje('Petición de reapertura enviada. Queda pendiente de revisión por Coordinación o Administración.');
      await cargarTodo();
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setEnviandoPeticion(false);
    }
  }

  async function manejarEvaluarPeticion(peticionId, decision) {
    setError('');
    setMensaje('');
    const just = (evalJustificacion[peticionId] || '').trim();
    if (!just) {
      setError('Debes escribir una justificación obligatoria para aprobar o rechazar la petición.');
      return;
    }
    setEvaluandoId(peticionId);
    try {
      await apiClient.patch(`/reaperturas/peticiones/${peticionId}/evaluar`, {
        decision,
        justificacion: just,
      });
      setMensaje(
        decision === 'aprobar'
          ? 'Petición de reapertura aprobada. El flujo de atención se ha habilitado en estado En proceso.'
          : 'Petición de reapertura rechazada. Se conservó el estado anterior y el motivo quedó auditado.'
      );
      await cargarTodo();
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setEvaluandoId(null);
    }
  }

  async function subirAdjunto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubiendo(true);
    setError('');
    setMensaje('');
    try {
      const fd = new FormData();
      fd.append('archivo', file);
      await apiClient.post(`/solicitudes/${id}/adjuntos`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setMensaje(`Evidencia "${file.name}" adjuntada correctamente.`);
      const rAdj = await apiClient.get(`/solicitudes/${id}/adjuntos`);
      setAdjuntos(rAdj.data?.data || []);
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setSubiendo(false);
      e.target.value = '';
    }
  }

  if (cargando) {
    return (
      <div className="card">
        <div className="skeleton-line" style={{ width: '35%', marginBottom: '1rem' }} />
        <div className="skeleton-line" style={{ width: '100%', height: 140 }} />
      </div>
    );
  }

  if (!solicitud) {
    return (
      <div className="card">
        <div className="alert alert-error">{error || 'Solicitud no encontrada o fuera de tu alcance.'}</div>
        <Link to="/solicitudes" className="btn btn-outline">
          Volver a solicitudes
        </Link>
      </div>
    );
  }

  const estadoActual = solicitud.estado?.nombre || 'registrada';
  const esEstadoFinal = Boolean(solicitud.estado?.esFinal) || ['cerrada', 'cancelada'].includes(estadoActual);
  const bloqueadaSla = Boolean(solicitud.plazo?.bloqueadaPorVencimiento);
  const vencidaSla = Boolean(solicitud.plazo?.vencida);
  const continuidadAutorizada = Boolean(solicitud.plazo?.continuidadAutorizada);

  // Transiciones permitidas según rol:
  // - Técnico no puede cerrar formalmente ('cerrada') ni cancelar ni operar si está bloqueada por SLA
  const transicionesBase = TRANSICIONES_POR_ESTADO[estadoActual] || [];
  const transicionesPosibles = esTecnico
    ? bloqueadaSla
      ? []
      : transicionesBase.filter((est) => !['cerrada', 'cancelada'].includes(est))
    : transicionesBase;

  const puedeCambiarEstado = !esCliente && transicionesPosibles.length > 0 && !(esTecnico && bloqueadaSla);
  const puedeSubirAdjunto = !(esTecnico && bloqueadaSla) && estadoActual !== 'cancelada';

  const asignacionActiva = asignaciones.find((a) => a.activa);
  const peticionPendiente = peticiones.find((p) => p.estado === 'pendiente');
  const clientePuedePedirReapertura =
    esCliente &&
    !peticionPendiente &&
    (['cerrada', 'resuelta'].includes(estadoActual) || vencidaSla);

  const idxActual =
    estadoActual === 'pendiente_informacion'
      ? 3
      : HITOS_STEPPER.findIndex((h) => h.key === estadoActual);

  const slaBadge = formatearSlaBadge(solicitud);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-kicker">Seguimiento operativo</div>
          <h1 className="page-title">Detalle de solicitud</h1>
          <p className="page-subtitle">
            Seguimiento completo de la solicitud; acciones visibles según rol, estado y vigencia de SLA.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <Link to="/solicitudes" className="btn btn-outline">
            Volver al listado
          </Link>
          {esAutorizador && !['resuelta', 'cerrada', 'cancelada'].includes(estadoActual) && (
            <Link to={`/solicitudes/${solicitud.id}/asignar`} className="btn btn-petrol">
              {asignacionActiva ? 'Reasignar técnico' : 'Asignar técnico'}
            </Link>
          )}
          {esAutorizador && estadoActual === 'cerrada' && (
            <Link to={`/solicitudes/${solicitud.id}/reabrir`} className="btn btn-primary">
              Reabrir solicitud
            </Link>
          )}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {mensaje && <div className="alert alert-success">{mensaje}</div>}
      {estadoSecciones.asignaciones.tipo !== 'ok' && (
        <div
          className={`alert ${estadoSecciones.asignaciones.tipo === 'restringido' ? 'alert-warn' : 'alert-error'}`}
          style={{ justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}
        >
          <span>{estadoSecciones.asignaciones.mensaje}</span>
          {estadoSecciones.asignaciones.tipo === 'error' && (
            <button type="button" className="btn btn-outline btn-sm" onClick={cargarTodo}>
              Reintentar
            </button>
          )}
        </div>
      )}

      {/* Alerta visual de Solicitud Vencida y Bloqueo SLA */}
      {bloqueadaSla && (
        <div className="alert alert-error" style={{ flexDirection: 'column', gap: '0.35rem' }}>
          <strong style={{ fontSize: '0.92rem' }}>
            Solicitud vencida y bloqueada por incumplimiento de SLA
          </strong>
          <span>
            El vencimiento del SLA no modifica el estado ni elimina el historial. Las acciones operativas del Técnico y el cierre formal permanecen restringidos hasta que un Administrador o Coordinador evalúe el caso y autorice la continuidad.
          </span>
        </div>
      )}

      {!bloqueadaSla && continuidadAutorizada && !esEstadoFinal && (
        <div className="alert alert-warn" style={{ flexDirection: 'column', gap: '0.25rem' }}>
          <strong>Continuidad operativa autorizada tras revisión SLA</strong>
          <span>
            Autorizada por {solicitud.continuidadAutorizadaPor?.nombre || 'Coordinación / Administración'}
            {solicitud.continuidadAutorizadaEn
              ? ` el ${new Date(solicitud.continuidadAutorizadaEn).toLocaleString('es-EC')}`
              : ''}
            {solicitud.continuidadJustificacion ? ` — Justificación: ${solicitud.continuidadJustificacion}` : ''}.
          </span>
        </div>
      )}

      {/* Cabecera de Código + Estado + SLA (HH:MM) + Stepper Horizontal */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap', marginBottom: '1.15rem' }}>
          <span className="mono" style={{ fontSize: '1.45rem', fontWeight: 700, color: 'var(--petrol-900)' }}>
            {solicitud.codigo}
          </span>
          <span className={`badge badge-${estadoActual}`} style={{ textTransform: 'capitalize' }}>
            {estadoActual.replace('_', ' ')}
          </span>
          <span className={`badge ${slaBadge.clase} mono`}>{slaBadge.texto}</span>
          {solicitud.fechaLimite && (
            <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>
              Límite SLA: {new Date(solicitud.fechaLimite).toLocaleString('es-EC')}
            </span>
          )}
        </div>

        <div className="stepper-bar" style={{ marginBottom: 0 }}>
          {HITOS_STEPPER.map((h, i) => {
            const done = estadoActual === 'cerrada' ? true : idxActual > i;
            const current = estadoActual !== 'cerrada' && idxActual === i;
            return (
              <div key={h.key} className={`stepper-item ${done ? 'done' : current ? 'current' : ''}`}>
                <span className="stepper-dot">
                  {done ? (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  ) : (
                    i + 1
                  )}
                </span>
                <span className="stepper-label">{h.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Panel exclusivo Admin / Coordinador para autorizar continuidad de solicitud vencida */}
      {esAutorizador && bloqueadaSla && (
        <div className="card" style={{ borderLeft: '4px solid var(--danger-text)', background: '#fffaf9' }}>
          <h3 className="card-title">Evaluación de solicitud vencida &middot; Autorizar continuidad</h3>
          <p className="card-subtitle">
            Registra la justificación obligatoria para desbloquear el flujo operativo y notificar a los usuarios autorizados.
          </p>
          <form onSubmit={manejarAutorizarContinuidad}>
            <div style={{ display: 'grid', gridTemplateColumns: '1.8fr 0.7fr auto', gap: '0.85rem', alignItems: 'end' }}>
              <div>
                <label className="form-label">Justificación de continuidad *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Ej. Demora por repuesto importado; se autoriza continuar intervención en sitio"
                  value={justificacionCont}
                  onChange={(e) => setJustificacionCont(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="form-label">Extensión opcional (horas)</label>
                <input
                  type="number"
                  min="0"
                  max="168"
                  className="form-control mono"
                  placeholder="0"
                  value={horasExtension}
                  onChange={(e) => setHorasExtension(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={autorizandoCont}>
                {autorizandoCont ? 'Autorizando...' : 'Autorizar continuidad'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Dos tarjetas superiores: Datos Principales + Acciones según permisos */}
      <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="form-label">Datos principales</div>
          <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--petrol-900)', marginBottom: '0.4rem' }}>
            Cliente: {solicitud.cliente?.razonSocial} &bull; Sede: {solicitud.sede?.nombre} ({solicitud.sede?.ciudad || 'Guayaquil'})
          </div>
          <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
            Área: <strong>{solicitud.categoria?.especialidad?.nombre || 'Servicios Técnicos'}</strong> &bull; Categoría:{' '}
            {solicitud.categoria?.nombre}
            {solicitud.equipoAfectado ? ` · Equipo: ${solicitud.equipoAfectado}` : ''}
          </div>
          <div style={{ fontSize: '0.86rem', color: 'var(--text-body)', background: 'var(--bg-canvas)', padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
            <strong>Descripción:</strong> {solicitud.descripcion}
          </div>
          {asignacionActiva && (
            <div style={{ marginTop: '0.75rem', fontSize: '0.82rem', color: 'var(--petrol-600)' }}>
              <strong>Técnico asignado:</strong> {asignacionActiva.tecnico?.usuario?.nombre} —{' '}
              <span style={{ color: 'var(--text-muted)' }}>Justificación: {asignacionActiva.justificacion}</span>
            </div>
          )}
        </div>

        <div className="card" style={{ marginBottom: 0 }}>
          <div className="form-label">Acciones según permisos ({rol})</div>

          {esTecnico && bloqueadaSla ? (
            <div className="info-callout" style={{ marginBottom: 0, background: 'var(--danger-bg)', borderColor: 'var(--danger-border)', color: 'var(--danger-text)' }}>
              <strong>Acciones restringidas por vencimiento SLA.</strong> No puedes registrar intervenciones, cambios de estado ni resolución hasta que el Coordinador o Administrador autorice la continuidad. Puedes consultar el historial y las evidencias existentes.
            </div>
          ) : !puedeCambiarEstado ? (
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
              {esCliente
                ? 'Tu rol Cliente permite consultar avances, visualizar/adjuntar evidencias y enviar peticiones formales de reapertura sin modificar directamente los estados.'
                : esTecnico && estadoActual === 'resuelta'
                ? 'Tu intervención fue registrada como Resuelta. El cierre formal corresponde exclusivamente al Coordinador o Administrador.'
                : estadoActual === 'cancelada'
                ? 'Esta solicitud fue cancelada y permanece en modo solo consulta para preservar su trazabilidad.'
                : esTecnico
                ? 'Esta solicitud se encuentra en estado final. Como Técnico puedes consultar su información, historial y evidencias, sin reabrir ni modificar su estado.'
                : 'Esta solicitud se encuentra cerrada. Si requieres habilitarla nuevamente, utiliza la opción Reabrir solicitud.'}
            </p>
          ) : (
            <form onSubmit={manejarCambioEstado}>
              <div className="grid-2" style={{ gap: '0.75rem' }}>
                <div className="form-group" style={{ marginBottom: '0.65rem' }}>
                  <label className="form-label">Siguiente estado</label>
                  <select
                    className="form-control"
                    value={estadoNuevo}
                    onChange={(e) => setEstadoNuevo(e.target.value)}
                    required
                  >
                    <option value="">Seleccionar...</option>
                    {transicionesPosibles.map((est) => (
                      <option key={est} value={est}>
                        {est.replace('_', ' ').toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: '0.65rem' }}>
                  <label className="form-label">Comentario de auditoría</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Detalle del avance..."
                    value={comentario}
                    onChange={(e) => setComentario(e.target.value)}
                  />
                </div>
              </div>

              {['resuelta', 'cerrada'].includes(estadoNuevo) && (
                <div className="form-group" style={{ marginBottom: '0.65rem' }}>
                  <label className="form-label">Resolución técnica documentada *</label>
                  <textarea
                    className="form-control"
                    rows="2"
                    placeholder="Describe la reparación ejecutada y las pruebas de funcionamiento..."
                    value={resolucion}
                    onChange={(e) => setResolucion(e.target.value)}
                    required
                  />
                </div>
              )}

              <button type="submit" className="btn btn-primary btn-sm">
                Registrar transición
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Formulario de Petición de Reapertura exclusivo para el Cliente */}
      {clientePuedePedirReapertura && (
        <div className="card" style={{ borderLeft: '4px solid var(--copper-500)' }}>
          <h3 className="card-title">Solicitar reapertura de la solicitud</h3>
          <p className="card-subtitle">
            Si el problema no fue solucionado o volvió a presentarse, envía una petición formal. El Coordinador o Administrador la revisará antes de habilitar nuevamente la atención.
          </p>
          <form onSubmit={manejarEnviarPeticionReapertura}>
            <div className="grid-2" style={{ gap: '0.85rem' }}>
              <div className="form-group">
                <label className="form-label">Motivo de reapertura *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Ej. Falla recurrente tras la intervención"
                  value={motivoReap}
                  onChange={(e) => setMotivoReap(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Evidencia adicional (opcional)</label>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.doc,.docx"
                  className="form-control"
                  onChange={(e) => setArchivoReap(e.target.files?.[0] || null)}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Descripción del problema *</label>
              <textarea
                className="form-control"
                rows="3"
                placeholder="Explica los síntomas actuales y por qué requieres una nueva revisión técnica..."
                value={descReap}
                onChange={(e) => setDescReap(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={enviandoPeticion}>
              {enviandoPeticion ? 'Enviando petición...' : 'Enviar petición de reapertura'}
            </button>
          </form>
        </div>
      )}

      {/* Historial y evaluación de Peticiones de Reapertura */}
      {(peticiones.length > 0 || estadoSecciones.peticiones.tipo !== 'ok') && (
        <div className="card">
          <h3 className="card-title">Peticiones de reapertura ({peticiones.length})</h3>
          <p className="card-subtitle">
            Control de peticiones enviadas por el Cliente y resoluciones de Coordinación / Administración.
          </p>
          {estadoSecciones.peticiones.tipo !== 'ok' ? (
            <div
              className={`alert ${estadoSecciones.peticiones.tipo === 'restringido' ? 'alert-warn' : 'alert-error'}`}
              style={{ justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: 0 }}
            >
              <span>{estadoSecciones.peticiones.mensaje}</span>
              {estadoSecciones.peticiones.tipo === 'error' && (
                <button type="button" className="btn btn-outline btn-sm" onClick={cargarTodo}>
                  Reintentar
                </button>
              )}
            </div>
          ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {peticiones.map((pet) => {
              const badgeCls =
                pet.estado === 'aprobada'
                  ? 'badge-ok'
                  : pet.estado === 'rechazada'
                  ? 'badge-danger'
                  : 'badge-warn';
              return (
                <div
                  key={pet.id}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '1rem',
                    background: 'var(--bg-canvas)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.45rem' }}>
                    <strong style={{ color: 'var(--petrol-900)' }}>{pet.motivo}</strong>
                    <span className={`badge ${badgeCls}`} style={{ textTransform: 'capitalize' }}>
                      {pet.estado}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-body)', marginBottom: '0.4rem' }}>
                    {pet.descripcion}
                  </p>
                  <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                    Solicitada por: {pet.solicitadaPor?.nombre || 'Cliente'} &bull;{' '}
                    {pet.creadaEn ? new Date(pet.creadaEn).toLocaleString('es-EC') : ''}
                  </div>

                  {pet.estado !== 'pendiente' && pet.justificacionEvaluacion && (
                    <div style={{ marginTop: '0.6rem', paddingTop: '0.6rem', borderTop: '1px solid var(--border)', fontSize: '0.83rem' }}>
                      <strong>Evaluación ({pet.evaluadaPor?.nombre || 'Autorizador'}):</strong>{' '}
                      {pet.justificacionEvaluacion}
                    </div>
                  )}

                  {esAutorizador && pet.estado === 'pendiente' && (
                    <div style={{ marginTop: '0.85rem', paddingTop: '0.85rem', borderTop: '1px solid var(--border)' }}>
                      <label className="form-label">Justificación obligatoria de aprobación o rechazo *</label>
                      <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
                        <input
                          type="text"
                          className="form-control"
                          style={{ flex: 1, minWidth: 220 }}
                          placeholder="Registra la justificación de tu decisión..."
                          value={evalJustificacion[pet.id] || ''}
                          onChange={(e) =>
                            setEvalJustificacion((prev) => ({ ...prev, [pet.id]: e.target.value }))
                          }
                        />
                        <button
                          type="button"
                          className="btn btn-petrol btn-sm"
                          disabled={evaluandoId === pet.id}
                          onClick={() => manejarEvaluarPeticion(pet.id, 'aprobar')}
                        >
                          Aprobar reapertura
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={evaluandoId === pet.id}
                          onClick={() => manejarEvaluarPeticion(pet.id, 'rechazar')}
                        >
                          Rechazar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          )}
        </div>
      )}

      {/* Grid Principal: Línea de Tiempo de Auditoría + Evidencias Adjuntas */}
      <div className="grid-asymmetric" style={{ alignItems: 'start', marginBottom: '1.25rem' }}>
        <div className="card" style={{ marginBottom: 0 }}>
          <h3 className="card-title">Historial de auditoría &middot; línea de tiempo</h3>
          <p className="card-subtitle">Registro inalterable almacenado en PostgreSQL ({historial.length} eventos).</p>

          {historial.length === 0 ? (
            <div className="empty-state">Sin eventos de historial registrados.</div>
          ) : (
            <div className="audit-timeline">
              {historial.map((h, idx) => {
                const isLast = idx === historial.length - 1;
                const estAnt = h.estadoAnterior?.nombre || '—';
                const estNvo = h.estadoNuevo?.nombre || '';
                return (
                  <div key={h.id} className="audit-entry">
                    <span className={`audit-dot ${isLast ? 'latest' : ''}`} />
                    <div className="audit-time">
                      {h.creadoEn ? new Date(h.creadoEn).toLocaleString('es-EC') : ''}
                    </div>
                    <div className="audit-title" style={{ textTransform: 'capitalize' }}>
                      {estAnt.replace('_', ' ')} &rarr; {estNvo.replace('_', ' ')}
                    </div>
                    <div className="audit-meta">{h.usuario?.nombre || 'Sistema'}</div>
                    {h.comentario && <div className="audit-comment">{h.comentario}</div>}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
            <h3 className="card-title" style={{ marginBottom: 0 }}>Evidencias adjuntas ({adjuntos.length})</h3>
            {puedeSubirAdjunto && (
              <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer', margin: 0 }}>
                {subiendo ? 'Subiendo...' : '+ Adjuntar'}
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.doc,.docx"
                  style={{ display: 'none' }}
                  onChange={subirAdjunto}
                  disabled={subiendo}
                />
              </label>
            )}
          </div>

          {estadoSecciones.adjuntos.tipo !== 'ok' ? (
            <div
              className={`alert ${estadoSecciones.adjuntos.tipo === 'restringido' ? 'alert-warn' : 'alert-error'}`}
              style={{ justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: 0 }}
            >
              <span>{estadoSecciones.adjuntos.mensaje}</span>
              {estadoSecciones.adjuntos.tipo === 'error' && (
                <button type="button" className="btn btn-outline btn-sm" onClick={cargarTodo}>
                  Reintentar
                </button>
              )}
            </div>
          ) : adjuntos.length === 0 ? (
            <div className="empty-state" style={{ padding: '1.5rem 0.5rem' }}>
              No hay archivos adjuntos en esta solicitud.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {adjuntos.map((adj) => (
                <div
                  key={adj.id}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.8rem 0.9rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.75rem',
                    background: 'var(--bg-canvas)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--petrol-900)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {adj.nombreArchivo}
                    </div>
                    <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      {(adj.tamanoBytes / 1024).toFixed(1)} KB &bull;{' '}
                      {adj.subidoEn ? new Date(adj.subidoEn).toLocaleString('es-EC') : ''}
                    </div>
                    {adj.subidoPor?.nombre && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Cargó: {adj.subidoPor.nombre}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => abrirVisorAdjunto(adj)}
                    disabled={cargandoVisor}
                  >
                    Abrir
                  </button>
                </div>
              ))}
            </div>
          )}

          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '1rem' }}>
            Haz clic en Abrir para previsualizar la evidencia dentro de la plataforma y descargarla solo si lo deseas.
          </p>
        </div>
      </div>

      {/* Pie de Resolución y Cierre */}
      <div className="card" style={{ background: 'var(--surface-muted)', marginBottom: 0 }}>
        <div className="form-label">Resolución y cierre</div>
        {solicitud.resolucion ? (
          <p style={{ fontSize: '0.88rem', color: 'var(--petrol-900)', fontWeight: 500 }}>
            {solicitud.resolucion}
          </p>
        ) : (
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            La resolución técnica documentada es obligatoria para concluir y cerrar la solicitud (Regla de Negocio 1). El cierre formal corresponde exclusivamente al Coordinador o Administrador.
          </p>
        )}
      </div>

      {/* Ventana Flotante de Previsualización de Evidencias (sin descarga automática) */}
      {visor && (
        <div className="modal-backdrop" onClick={cerrarVisor}>
          <div
            className="modal-card"
            style={{ maxWidth: 860, padding: '1.25rem 1.4rem' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1rem',
                paddingBottom: '0.85rem',
                borderBottom: '1px solid var(--border)',
                marginBottom: '1rem',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <h3 style={{ fontSize: '1.08rem', color: 'var(--petrol-900)', wordBreak: 'break-word' }}>
                  {visor.adj.nombreArchivo}
                </h3>
                <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  {visor.tipoMime} &bull; {(visor.adj.tamanoBytes / 1024).toFixed(1)} KB
                  {visor.adj.subidoPor?.nombre ? ` · Cargó: ${visor.adj.subidoPor.nombre}` : ''}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.55rem' }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={descargarDesdeVisor}>
                  Descargar
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={cerrarVisor}>
                  Cerrar
                </button>
              </div>
            </div>

            <div
              style={{
                background: 'var(--bg-canvas)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                minHeight: 320,
                maxHeight: '70vh',
                overflow: 'auto',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: visor.tipoMime.startsWith('image/') ? '1rem' : 0,
              }}
            >
              {visor.tipoMime.startsWith('image/') ? (
                <img
                  src={visor.blobUrl}
                  alt={visor.adj.nombreArchivo}
                  style={{ maxWidth: '100%', maxHeight: '66vh', objectFit: 'contain', borderRadius: 6 }}
                />
              ) : visor.tipoMime === 'application/pdf' ? (
                <iframe
                  src={visor.blobUrl}
                  title={visor.adj.nombreArchivo}
                  style={{ width: '100%', height: '68vh', border: 'none' }}
                />
              ) : visor.textoContenido !== null ? (
                <pre
                  className="mono"
                  style={{
                    width: '100%',
                    padding: '1.25rem',
                    fontSize: '0.84rem',
                    whiteSpace: 'pre-wrap',
                    color: 'var(--petrol-900)',
                    margin: 0,
                  }}
                >
                  {visor.textoContenido}
                </pre>
              ) : (
                <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  <p style={{ marginBottom: '0.85rem', fontSize: '0.9rem' }}>
                    Este formato ({visor.tipoMime}) no cuenta con previsualización nativa en el navegador.
                  </p>
                  <button type="button" className="btn btn-primary btn-sm" onClick={descargarDesdeVisor}>
                    Descargar archivo
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
