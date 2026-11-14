// Gestión Integral de Solicitudes: Filtros Combinados, Creación, Asignación de Técnicos,
// Archivos Adjuntos, Reapertura Autorizada e Historial Inalterable (I3, I2, I1, I4 - Semana 2)
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import apiClient, { API_BASE_URL, extraerMensajeError } from '../api/client';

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

export default function SolicitudesPage() {
  const { usuario } = useAuth();
  const rol = usuario?.rol || '';

  const [solicitudes, setSolicitudes] = useState([]);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [page, setPage] = useState(1);

  // Filtros combinados (Semana 2)
  const [busquedaQ, setBusquedaQ] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [filtroPrioridad, setFiltroPrioridad] = useState('');
  const [filtroPlazo, setFiltroPlazo] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  // Catálogos para crear solicitud
  const [categorias, setCategorias] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [sedes, setSedes] = useState([]);

  // Modal de Nueva Solicitud
  const [mostrarNueva, setMostrarNueva] = useState(false);
  const [formNueva, setFormNueva] = useState({
    clienteId: usuario?.clienteId || '',
    sedeId: '',
    categoriaId: '',
    prioridad: 'alta',
    descripcion: '',
    equipoAfectado: '',
  });
  const [archivoInicial, setArchivoInicial] = useState(null);
  const [errorNueva, setErrorNueva] = useState('');

  // Modal de Detalle + Historial + Cambio de Estado + Asignación + Adjuntos + Reapertura
  const [seleccionada, setSeleccionada] = useState(null);
  const [historial, setHistorial] = useState([]);
  const [asignacionesHist, setAsignacionesHist] = useState([]);
  const [adjuntos, setAdjuntos] = useState([]);
  const [tecnicosDisponibles, setTecnicosDisponibles] = useState([]);

  const [estadoNuevo, setEstadoNuevo] = useState('');
  const [resolucion, setResolucion] = useState('');
  const [comentario, setComentario] = useState('');
  const [mensajeEstado, setMensajeEstado] = useState('');
  const [errorEstado, setErrorEstado] = useState('');

  // Estado para Asignación / Reasignación de Técnico (I4)
  const [tecnicoSeleccionadoId, setTecnicoSeleccionadoId] = useState('');
  const [justificacionAsignacion, setJustificacionAsignacion] = useState('');
  const [errorAsignacion, setErrorAsignacion] = useState('');
  const [mensajeAsignacion, setMensajeAsignacion] = useState('');

  // Estado para Reapertura Autorizada (I1)
  const [comentarioReapertura, setComentarioReapertura] = useState('');
  const [errorReapertura, setErrorReapertura] = useState('');

  // Estado para Subida de Adjuntos (I1)
  const [archivoSubir, setArchivoSubir] = useState(null);
  const [errorAdjunto, setErrorAdjunto] = useState('');
  const [mensajeAdjunto, setMensajeAdjunto] = useState('');

  async function cargarSolicitudes() {
    setCargando(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10' });
      if (busquedaQ.trim()) params.set('q', busquedaQ.trim());
      if (filtroEstado) params.set('estado', filtroEstado);
      if (filtroPrioridad) params.set('prioridad', filtroPrioridad);
      if (filtroPlazo === 'vencidas') params.set('vencidas', 'true');
      if (filtroPlazo === 'porVencer') params.set('porVencer', 'true');
      if (fechaDesde) params.set('fechaDesde', fechaDesde);
      if (fechaHasta) params.set('fechaHasta', fechaHasta);

      const res = await apiClient.get(`/solicitudes?${params.toString()}`);
      const d = res.data?.data || {};
      setSolicitudes(d.solicitudes || []);
      setTotalPaginas(d.totalPaginas || 1);
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarSolicitudes();
  }, [page, filtroEstado, filtroPrioridad, filtroPlazo, fechaDesde, fechaHasta]);

  async function abrirModalNueva() {
    setErrorNueva('');
    setArchivoInicial(null);
    try {
      const [resCat, resCli] = await Promise.all([
        apiClient.get('/categorias-servicio?activa=true'),
        ['administrador', 'coordinador', 'cliente'].includes(rol)
          ? apiClient.get('/clientes?activo=true')
          : Promise.resolve({ data: { data: [] } }),
      ]);
      const cats = resCat.data?.data || [];
      const clis = resCli.data?.data || [];
      setCategorias(cats);
      setClientes(clis);

      const clienteInicial = usuario?.clienteId || clis[0]?.id || '';
      const sedesIni = clis.find((c) => c.id === Number(clienteInicial))?.sedes || [];
      setSedes(sedesIni);
      setFormNueva({
        clienteId: clienteInicial,
        sedeId: sedesIni[0]?.id || '',
        categoriaId: cats[0]?.id || '',
        prioridad: 'alta',
        descripcion: '',
        equipoAfectado: '',
      });
      setMostrarNueva(true);
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  function cambiarClienteNueva(cid) {
    const cli = clientes.find((c) => c.id === Number(cid));
    const listaSedes = cli?.sedes || [];
    setSedes(listaSedes);
    setFormNueva((f) => ({
      ...f,
      clienteId: cid,
      sedeId: listaSedes[0]?.id || '',
    }));
  }

  async function subirArchivoASolicitud(solicitudId, file) {
    const fd = new FormData();
    fd.append('archivo', file);
    await apiClient.post(`/solicitudes/${solicitudId}/adjuntos`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  }

  async function crearSolicitud(e) {
    e.preventDefault();
    setErrorNueva('');
    try {
      const res = await apiClient.post('/solicitudes', {
        clienteId: Number(formNueva.clienteId),
        sedeId: Number(formNueva.sedeId),
        categoriaId: Number(formNueva.categoriaId),
        prioridad: formNueva.prioridad,
        descripcion: formNueva.descripcion,
        equipoAfectado: formNueva.equipoAfectado,
      });
      const creada = res.data?.data;
      if (archivoInicial && creada?.id) {
        await subirArchivoASolicitud(creada.id, archivoInicial);
      }
      setMostrarNueva(false);
      cargarSolicitudes();
    } catch (err) {
      setErrorNueva(extraerMensajeError(err));
    }
  }

  async function verDetalle(id) {
    setErrorEstado('');
    setMensajeEstado('');
    setErrorAsignacion('');
    setMensajeAsignacion('');
    setErrorReapertura('');
    setErrorAdjunto('');
    setMensajeAdjunto('');
    setComentarioReapertura('');
    setJustificacionAsignacion('');
    setArchivoSubir(null);

    try {
      const [resDet, resHist, resAdj, resAsig] = await Promise.all([
        apiClient.get(`/solicitudes/${id}`),
        apiClient.get(`/solicitudes/${id}/historial`),
        apiClient.get(`/solicitudes/${id}/adjuntos`),
        apiClient.get(`/solicitudes/${id}/asignaciones`),
      ]);
      const sol = resDet.data?.data;
      setSeleccionada(sol);
      setHistorial(resHist.data?.data || []);
      setAdjuntos(resAdj.data?.data || []);
      setAsignacionesHist(resAsig.data?.data || []);

      const opciones = TRANSICIONES_POR_ESTADO[sol?.estado?.nombre] || [];
      setEstadoNuevo(opciones[0] || '');
      setResolucion(sol?.resolucion || '');
      setComentario('');

      if (['administrador', 'coordinador'].includes(rol)) {
        const resTec = await apiClient.get('/tecnicos');
        const listaTec = (resTec.data?.data || []).filter((t) => t.activo && t.disponible);
        setTecnicosDisponibles(listaTec);
        setTecnicoSeleccionadoId(listaTec[0]?.id || '');
      }
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  async function aplicarCambioEstado(e) {
    e.preventDefault();
    setErrorEstado('');
    setMensajeEstado('');
    try {
      await apiClient.patch(`/solicitudes/${seleccionada.id}/estado`, {
        estadoNuevo,
        resolucion: resolucion || undefined,
        comentario: comentario || undefined,
      });
      setMensajeEstado('Estado actualizado y registrado en auditoría.');
      await verDetalle(seleccionada.id);
      cargarSolicitudes();
    } catch (err) {
      setErrorEstado(extraerMensajeError(err));
    }
  }

  async function asignarOReasignarTecnico(e) {
    e.preventDefault();
    setErrorAsignacion('');
    setMensajeAsignacion('');
    try {
      await apiClient.post(`/solicitudes/${seleccionada.id}/asignaciones`, {
        tecnicoId: Number(tecnicoSeleccionadoId),
        justificacion: justificacionAsignacion,
      });
      setMensajeAsignacion('Técnico asignado y notificado correctamente.');
      await verDetalle(seleccionada.id);
      cargarSolicitudes();
    } catch (err) {
      setErrorAsignacion(extraerMensajeError(err));
    }
  }

  async function ejecutarReapertura(e) {
    e.preventDefault();
    setErrorReapertura('');
    try {
      await apiClient.post(`/solicitudes/${seleccionada.id}/reabrir`, {
        comentario: comentarioReapertura,
      });
      setMensajeEstado('Solicitud reabierta exitosamente a estado en_proceso.');
      await verDetalle(seleccionada.id);
      cargarSolicitudes();
    } catch (err) {
      setErrorReapertura(extraerMensajeError(err));
    }
  }

  async function manejarSubidaAdjunto(e) {
    e.preventDefault();
    setErrorAdjunto('');
    setMensajeAdjunto('');
    if (!archivoSubir) {
      setErrorAdjunto('Selecciona un archivo antes de subir.');
      return;
    }
    try {
      await subirArchivoASolicitud(seleccionada.id, archivoSubir);
      setMensajeAdjunto('Archivo adjunto subido correctamente.');
      setArchivoSubir(null);
      const resAdj = await apiClient.get(`/solicitudes/${seleccionada.id}/adjuntos`);
      setAdjuntos(resAdj.data?.data || []);
    } catch (err) {
      setErrorAdjunto(extraerMensajeError(err));
    }
  }

  async function descargarAdjunto(adj) {
    try {
      const res = await apiClient.get(`/adjuntos/${adj.id}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', adj.nombreArchivo || `adjunto_${adj.id}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      setErrorAdjunto(extraerMensajeError(err));
    }
  }

  const puedeCrear = ['cliente', 'coordinador', 'administrador'].includes(rol);
  const puedeCambiarEstado = ['administrador', 'coordinador', 'tecnico'].includes(rol);
  const puedeAsignarYReabrir = ['administrador', 'coordinador'].includes(rol);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 700 }}>Solicitudes de Servicio Técnico</h1>
          <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
            Ciclo completo: registro, asignación justificada, atención, adjuntos, cierre, reapertura y auditoría.
          </p>
        </div>
        {puedeCrear && (
          <button type="button" className="btn btn-primary" onClick={abrirModalNueva}>
            Nueva Solicitud
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Barra de filtros combinados (Semana 2) */}
      <div className="card" style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div style={{ flex: '1 1 200px' }}>
          <label className="form-label">Buscar por código o texto</label>
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            <input
              type="text"
              className="form-control"
              placeholder="Ej. SOL-2026 o compresor..."
              value={busquedaQ}
              onChange={(e) => setBusquedaQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && cargarSolicitudes()}
            />
            <button type="button" className="btn btn-outline" onClick={() => { setPage(1); cargarSolicitudes(); }}>
              Buscar
            </button>
          </div>
        </div>

        <div>
          <label className="form-label">Estado</label>
          <select className="form-control" value={filtroEstado} onChange={(e) => { setPage(1); setFiltroEstado(e.target.value); }}>
            <option value="">Todos los estados</option>
            <option value="registrada">Registrada</option>
            <option value="aprobada">Aprobada</option>
            <option value="asignada">Asignada</option>
            <option value="en_proceso">En proceso</option>
            <option value="pendiente_informacion">Pendiente información</option>
            <option value="resuelta">Resuelta</option>
            <option value="cerrada">Cerrada</option>
            <option value="cancelada">Cancelada</option>
          </select>
        </div>

        <div>
          <label className="form-label">Prioridad</label>
          <select className="form-control" value={filtroPrioridad} onChange={(e) => { setPage(1); setFiltroPrioridad(e.target.value); }}>
            <option value="">Todas</option>
            <option value="critica">Crítica (4h)</option>
            <option value="alta">Alta (24h)</option>
            <option value="media">Media (72h)</option>
            <option value="baja">Baja (168h)</option>
          </select>
        </div>

        <div>
          <label className="form-label">Plazo SLA</label>
          <select className="form-control" value={filtroPlazo} onChange={(e) => { setPage(1); setFiltroPlazo(e.target.value); }}>
            <option value="">Todos</option>
            <option value="porVencer">Próximas a vencer (&le; 4h)</option>
            <option value="vencidas">Vencidas</option>
          </select>
        </div>

        <div>
          <label className="form-label">Desde</label>
          <input type="date" className="form-control" value={fechaDesde} onChange={(e) => { setPage(1); setFechaDesde(e.target.value); }} />
        </div>

        <div>
          <label className="form-label">Hasta</label>
          <input type="date" className="form-control" value={fechaHasta} onChange={(e) => { setPage(1); setFechaHasta(e.target.value); }} />
        </div>

        <button
          type="button"
          className="btn btn-outline"
          onClick={() => {
            setBusquedaQ('');
            setFiltroEstado('');
            setFiltroPrioridad('');
            setFiltroPlazo('');
            setFechaDesde('');
            setFechaHasta('');
            setPage(1);
          }}
        >
          Limpiar
        </button>
      </div>

      {/* Tabla de solicitudes */}
      <div className="card table-responsive">
        {cargando ? (
          <p style={{ padding: '1rem', color: '#64748b' }}>Cargando solicitudes...</p>
        ) : solicitudes.length === 0 ? (
          <p style={{ padding: '1rem', color: '#64748b' }}>No se encontraron solicitudes con los filtros seleccionados.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Cliente / Sede</th>
                <th>Categoría</th>
                <th>Técnico Activo</th>
                <th>Prioridad</th>
                <th>Estado</th>
                <th>Plazo / Vencimiento</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {solicitudes.map((s) => {
                const tecActivo = s.asignaciones?.[0]?.tecnico?.usuario?.nombre;
                return (
                  <tr key={s.id}>
                    <td><strong>{s.codigo}</strong></td>
                    <td>
                      {s.cliente?.razonSocial} <br />
                      <small style={{ color: '#64748b' }}>{s.sede?.nombre}</small>
                    </td>
                    <td>{s.categoria?.nombre}</td>
                    <td>
                      {tecActivo ? (
                        <span style={{ fontWeight: 600, color: '#1e3a8a' }}>{tecActivo}</span>
                      ) : (
                        <span style={{ color: '#94a3b8', fontSize: '0.82rem' }}>Sin asignar</span>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${s.prioridad?.nombre === 'critica' ? 'badge-danger' : s.prioridad?.nombre === 'alta' ? 'badge-warn' : 'badge-neutral'}`}>
                        {s.prioridad?.nombre}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${s.estado?.esFinal ? 'badge-ok' : 'badge-rol'}`}>
                        {s.estado?.nombre}
                      </span>
                    </td>
                    <td>
                      {s.plazo?.vencida ? (
                        <span className="badge badge-danger">Vencida</span>
                      ) : s.plazo?.proximaAVencer ? (
                        <span className="badge badge-warn">Por vencer ({s.plazo?.horasRestantes}h)</span>
                      ) : (
                        <span className="badge badge-ok">En plazo</span>
                      )}
                      <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '0.2rem' }}>
                        Límite: {s.fechaLimite ? new Date(s.fechaLimite).toLocaleString() : 'N/A'}
                      </div>
                    </td>
                    <td>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => verDetalle(s.id)}>
                        Gestionar / Detalle
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
          <span style={{ fontSize: '0.84rem', color: '#64748b' }}>
            Página {page} de {totalPaginas}
          </span>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Anterior
            </button>
            <button type="button" className="btn btn-outline btn-sm" disabled={page >= totalPaginas} onClick={() => setPage((p) => p + 1)}>
              Siguiente
            </button>
          </div>
        </div>
      </div>

      {/* Modal: Registrar Nueva Solicitud (con soporte de archivo adjunto) */}
      {mostrarNueva && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h3 style={{ marginBottom: '1rem' }}>Registrar Nueva Solicitud de Servicio</h3>
            {errorNueva && <div className="alert alert-error">{errorNueva}</div>}

            <form onSubmit={crearSolicitud}>
              {rol !== 'cliente' && (
                <div className="form-group">
                  <label className="form-label">Cliente</label>
                  <select className="form-control" value={formNueva.clienteId} onChange={(e) => cambiarClienteNueva(e.target.value)} required>
                    {clientes.map((c) => (
                      <option key={c.id} value={c.id}>{c.razonSocial} ({c.identificacion})</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Sede</label>
                <select className="form-control" value={formNueva.sedeId} onChange={(e) => setFormNueva({ ...formNueva, sedeId: e.target.value })} required>
                  {sedes.map((s) => (
                    <option key={s.id} value={s.id}>{s.nombre} — {s.direccion}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Categoría de Servicio</label>
                <select className="form-control" value={formNueva.categoriaId} onChange={(e) => setFormNueva({ ...formNueva, categoriaId: e.target.value })} required>
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>{c.nombre} ({c.especialidad?.nombre})</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Prioridad</label>
                <select className="form-control" value={formNueva.prioridad} onChange={(e) => setFormNueva({ ...formNueva, prioridad: e.target.value })}>
                  <option value="baja">Baja (168 horas)</option>
                  <option value="media">Media (72 horas)</option>
                  <option value="alta">Alta (24 horas)</option>
                  <option value="critica">Crítica (4 horas)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Equipo afectado (opcional)</label>
                <input
                  type="text"
                  className="form-control"
                  value={formNueva.equipoAfectado}
                  onChange={(e) => setFormNueva({ ...formNueva, equipoAfectado: e.target.value })}
                  placeholder="Ej. Split Inverter Sala Servidores AC-01"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Descripción del problema *</label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={formNueva.descripcion}
                  onChange={(e) => setFormNueva({ ...formNueva, descripcion: e.target.value })}
                  placeholder="Describe detalladamente la falla técnica..."
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Archivo adjunto opcional (PDF, PNG, JPG, TXT, DOCX — máx. 5 MB)</label>
                <input
                  type="file"
                  className="form-control"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.doc,.docx"
                  onChange={(e) => setArchivoInicial(e.target.files?.[0] || null)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setMostrarNueva(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Registrar Solicitud
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Detalle Completo, Asignación, Estados, Reapertura, Adjuntos e Historial */}
      {seleccionada && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ fontSize: '1.2rem' }}>Solicitud {seleccionada.codigo}</h3>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  Registrada el {new Date(seleccionada.creadaEn).toLocaleString()}
                </span>
              </div>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setSeleccionada(null)}>
                Cerrar ventana
              </button>
            </div>

            <div className="section-box" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.55rem', fontSize: '0.88rem' }}>
              <div><strong>Estado actual:</strong> <span className="badge badge-rol">{seleccionada.estado?.nombre}</span></div>
              <div><strong>Prioridad:</strong> {seleccionada.prioridad?.nombre} ({seleccionada.prioridad?.plazoHoras}h)</div>
              <div><strong>Cliente:</strong> {seleccionada.cliente?.razonSocial}</div>
              <div><strong>Sede:</strong> {seleccionada.sede?.nombre}</div>
              <div><strong>Categoría:</strong> {seleccionada.categoria?.nombre}</div>
              <div>
                <strong>Técnico activo:</strong>{' '}
                {seleccionada.asignaciones?.[0]?.tecnico?.usuario?.nombre || 'Sin asignar'}
              </div>
              <div style={{ gridColumn: '1 / -1' }}><strong>Descripción:</strong> {seleccionada.descripcion}</div>
              {seleccionada.resolucion && (
                <div style={{ gridColumn: '1 / -1', background: '#dcfce7', padding: '0.55rem', borderRadius: '0.4rem', color: '#166534' }}>
                  <strong>Resolución técnica documentada:</strong> {seleccionada.resolucion}
                </div>
              )}
            </div>

            {mensajeEstado && <div className="alert alert-success">{mensajeEstado}</div>}

            {/* 1. Sección de Asignación y Reasignación Justificada de Técnicos (I4) */}
            {puedeAsignarYReabrir && !['cerrada', 'cancelada'].includes(seleccionada.estado?.nombre) && (
              <div className="section-box">
                <h4 style={{ marginBottom: '0.6rem', fontSize: '0.95rem' }}>
                  Asignar o Reasignar Técnico Especialista
                </h4>
                {errorAsignacion && <div className="alert alert-error">{errorAsignacion}</div>}
                {mensajeAsignacion && <div className="alert alert-success">{mensajeAsignacion}</div>}

                <form onSubmit={asignarOReasignarTecnico}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div className="form-group">
                      <label className="form-label">Técnico disponible (con carga actual)</label>
                      <select
                        className="form-control"
                        value={tecnicoSeleccionadoId}
                        onChange={(e) => setTecnicoSeleccionadoId(e.target.value)}
                        required
                      >
                        {tecnicosDisponibles.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.usuario?.nombre} — Carga: {t.cargaActual ?? 0}/{t.cargaMaxima} ({(t.especialidades || []).map((e) => e.nombre).join(', ')})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Justificación obligatoria de asignación *</label>
                      <input
                        type="text"
                        className="form-control"
                        value={justificacionAsignacion}
                        onChange={(e) => setJustificacionAsignacion(e.target.value)}
                        placeholder="Ej. Especialista en la categoría con menor carga"
                        required
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm">
                    {seleccionada.asignaciones?.length > 0 ? 'Confirmar Reasignación' : 'Asignar Técnico'}
                  </button>
                </form>
              </div>
            )}

            {/* 2. Sección de Cambio de Estado (I2) */}
            {puedeCambiarEstado && (TRANSICIONES_POR_ESTADO[seleccionada.estado?.nombre] || []).length > 0 && (
              <div className="section-box">
                <h4 style={{ marginBottom: '0.6rem', fontSize: '0.95rem' }}>Actualizar Estado de la Solicitud</h4>
                {errorEstado && <div className="alert alert-error">{errorEstado}</div>}

                <form onSubmit={aplicarCambioEstado}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div className="form-group">
                      <label className="form-label">Nuevo estado permitido</label>
                      <select className="form-control" value={estadoNuevo} onChange={(e) => setEstadoNuevo(e.target.value)}>
                        {(TRANSICIONES_POR_ESTADO[seleccionada.estado?.nombre] || []).map((est) => (
                          <option key={est} value={est}>{est}</option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Comentario de auditoría</label>
                      <input
                        type="text"
                        className="form-control"
                        value={comentario}
                        onChange={(e) => setComentario(e.target.value)}
                        placeholder="Nota del cambio de estado..."
                      />
                    </div>
                  </div>

                  {(estadoNuevo === 'resuelta' || estadoNuevo === 'cerrada') && (
                    <div className="form-group">
                      <label className="form-label">Resolución técnica documentada (obligatoria para cerrar) *</label>
                      <textarea
                        className="form-control"
                        rows={2}
                        value={resolucion}
                        onChange={(e) => setResolucion(e.target.value)}
                        placeholder="Detalle el trabajo técnico realizado..."
                      />
                    </div>
                  )}

                  <button type="submit" className="btn btn-primary btn-sm">
                    Guardar Cambio de Estado
                  </button>
                </form>
              </div>
            )}

            {/* 3. Sección de Reapertura Autorizada cuando la solicitud está Cerrada (I1) */}
            {puedeAsignarYReabrir && seleccionada.estado?.nombre === 'cerrada' && (
              <div className="section-box" style={{ borderColor: '#f59e0b', background: '#fffbeb' }}>
                <h4 style={{ marginBottom: '0.5rem', fontSize: '0.95rem', color: '#92400e' }}>
                  Reapertura Autorizada de Solicitud Cerrada (Solo Coordinador / Administrador)
                </h4>
                {errorReapertura && <div className="alert alert-error">{errorReapertura}</div>}
                <form onSubmit={ejecutarReapertura}>
                  <div className="form-group">
                    <label className="form-label">Motivo obligatorio de reapertura *</label>
                    <input
                      type="text"
                      className="form-control"
                      value={comentarioReapertura}
                      onChange={(e) => setComentarioReapertura(e.target.value)}
                      placeholder="Indique por qué se reabre la solicitud a en_proceso..."
                      required
                    />
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm">
                    Reabrir Solicitud a En Proceso
                  </button>
                </form>
              </div>
            )}

            {/* 4. Sección de Archivos Adjuntos (I1) */}
            <div className="section-box">
              <h4 style={{ marginBottom: '0.6rem', fontSize: '0.95rem' }}>
                Archivos Adjuntos ({adjuntos.length})
              </h4>
              {errorAdjunto && <div className="alert alert-error">{errorAdjunto}</div>}
              {mensajeAdjunto && <div className="alert alert-success">{mensajeAdjunto}</div>}

              <form onSubmit={manejarSubidaAdjunto} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                <input
                  type="file"
                  className="form-control"
                  style={{ maxWidth: '380px' }}
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.doc,.docx"
                  onChange={(e) => setArchivoSubir(e.target.files?.[0] || null)}
                />
                <button type="submit" className="btn btn-outline btn-sm">
                  Subir Adjunto
                </button>
              </form>

              {adjuntos.length === 0 ? (
                <div style={{ fontSize: '0.83rem', color: '#64748b' }}>No hay archivos adjuntos en esta solicitud.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {adjuntos.map((a) => (
                    <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#ffffff', padding: '0.5rem 0.75rem', borderRadius: '0.4rem', border: '1px solid #e2e8f0', fontSize: '0.84rem' }}>
                      <div>
                        <strong>{a.nombreArchivo}</strong>{' '}
                        <span style={{ color: '#64748b', fontSize: '0.76rem' }}>
                          ({Math.max(1, Math.round((a.tamanoBytes || 0) / 1024))} KB — subido por {a.subidoPor?.nombre || 'Usuario'})
                        </span>
                      </div>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => descargarAdjunto(a)}>
                        Descargar
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 5. Historial Inalterable de Auditoría (I2) */}
            <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '0.9rem' }}>
              <h4 style={{ marginBottom: '0.6rem', fontSize: '0.95rem' }}>
                Historial Inalterable de Auditoría ({historial.length})
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {historial.map((h) => (
                  <div key={h.id} style={{ padding: '0.6rem 0.8rem', background: '#f8fafc', borderRadius: '0.45rem', border: '1px solid #e2e8f0', fontSize: '0.84rem' }}>
                    <div>
                      <strong>{h.estadoAnterior ? `${h.estadoAnterior.nombre} -> ` : 'Registro inicial -> '} {h.estadoNuevo?.nombre}</strong>
                      {' '}por <em>{h.usuario?.nombre}</em>
                    </div>
                    <div style={{ color: '#334155', marginTop: '0.15rem' }}>{h.comentario}</div>
                    <div style={{ color: '#94a3b8', fontSize: '0.74rem', marginTop: '0.1rem' }}>
                      {new Date(h.creadoEn).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
