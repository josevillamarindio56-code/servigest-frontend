// Módulo de Agendamiento e Historial de Reservas de Servicio Técnico
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/client';

const FRANJAS = ['08:00 - 10:00', '10:00 - 12:00', '14:00 - 16:00', '16:00 - 18:00'];

const ETIQUETA_ESTADO = {
  pendiente: 'Pendiente',
  confirmada: 'Confirmada',
  en_curso: 'En curso',
  completada: 'Completada',
  cancelada: 'Cancelada',
};

function fechaHoyISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function ReservasPage() {
  const { usuario } = useAuth();
  const rol = String(usuario?.rol || '').toLowerCase();
  const esGestor = rol === 'administrador' || rol === 'coordinador';
  const puedeCrear = esGestor || rol === 'cliente';

  const [reservas, setReservas] = useState([]);
  const [resumen, setResumen] = useState({ total: 0, pendientes: 0, confirmadas: 0, enCurso: 0, completadas: 0, canceladas: 0 });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  // Filtros
  const [filtroQ, setFiltroQ] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [filtroDesde, setFiltroDesde] = useState('');
  const [filtroHasta, setFiltroHasta] = useState('');

  // Catálogos para formulario
  const [clientes, setClientes] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [tecnicos, setTecnicos] = useState([]);

  // Formulario nueva reserva
  const [mostrarForm, setMostrarForm] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [form, setForm] = useState({
    clienteId: '',
    sedeId: '',
    categoriaId: '',
    tecnicoId: '',
    fechaProgramada: fechaHoyISO(),
    franjaHoraria: FRANJAS[0],
    equipoAfectado: '',
    observaciones: '',
  });

  // Selector de técnico al confirmar una reserva pendiente
  const [tecnicoConfirmar, setTecnicoConfirmar] = useState({});
  const [actualizandoId, setActualizandoId] = useState(null);

  const cargarReservas = useCallback(async (filtrosActivos = {}) => {
    setCargando(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (filtrosActivos.q) params.set('q', filtrosActivos.q);
      if (filtrosActivos.estado) params.set('estado', filtrosActivos.estado);
      if (filtrosActivos.desde) params.set('desde', filtrosActivos.desde);
      if (filtrosActivos.hasta) params.set('hasta', filtrosActivos.hasta);
      params.set('limit', '50');

      const res = await apiClient.get(`/reservas?${params.toString()}`);
      setReservas(res.data?.data || []);
      if (res.data?.meta?.resumen) setResumen(res.data.meta.resumen);
    } catch (err) {
      setError(err.response?.data?.error?.mensaje || 'No se pudo cargar el historial de reservas.');
    } finally {
      setCargando(false);
    }
  }, []);

  const cargarCatalogos = useCallback(async () => {
    try {
      const reqs = [apiClient.get('/categorias-servicio')];
      if (puedeCrear) reqs.push(apiClient.get('/clientes'));
      if (esGestor) reqs.push(apiClient.get('/tecnicos'));

      const resultados = await Promise.allSettled(reqs);
      const catList = resultados[0]?.status === 'fulfilled' ? resultados[0].value.data?.data || [] : [];
      const cliList = puedeCrear && resultados[1]?.status === 'fulfilled' ? resultados[1].value.data?.data || [] : [];
      const tecIdx = puedeCrear ? 2 : 1;
      const tecList = esGestor && resultados[tecIdx]?.status === 'fulfilled' ? resultados[tecIdx].value.data?.data || [] : [];

      setCategorias(Array.isArray(catList) ? catList : []);
      setClientes(Array.isArray(cliList) ? cliList : []);
      setTecnicos(Array.isArray(tecList) ? tecList : []);

      // Preseleccionar valores iniciales útiles
      setForm((prev) => {
        const next = { ...prev };
        if (!next.categoriaId && catList[0]) next.categoriaId = String(catList[0].id);
        if (!next.clienteId && cliList[0]) {
          next.clienteId = String(cliList[0].id);
          if (cliList[0].sedes?.[0]) next.sedeId = String(cliList[0].sedes[0].id);
        }
        return next;
      });
    } catch {
      // silencioso
    }
  }, [puedeCrear, esGestor]);

  useEffect(() => {
    cargarReservas({});
    cargarCatalogos();
  }, [cargarReservas, cargarCatalogos]);

  const sedesDisponibles = useMemo(() => {
    if (!clientes.length) return [];
    const cli = clientes.find((c) => String(c.id) === String(form.clienteId)) || clientes[0];
    return (cli?.sedes || []).filter((s) => s.activa !== false);
  }, [clientes, form.clienteId]);

  function cambiarCliente(nuevoClienteId) {
    const cli = clientes.find((c) => String(c.id) === String(nuevoClienteId));
    const primeraSede = (cli?.sedes || []).find((s) => s.activa !== false);
    setForm((prev) => ({
      ...prev,
      clienteId: nuevoClienteId,
      sedeId: primeraSede ? String(primeraSede.id) : '',
    }));
  }

  async function manejarBuscar(e) {
    e.preventDefault();
    await cargarReservas({
      q: filtroQ.trim(),
      estado: filtroEstado,
      desde: filtroDesde,
      hasta: filtroHasta,
    });
  }

  function limpiarFiltros() {
    setFiltroQ('');
    setFiltroEstado('');
    setFiltroDesde('');
    setFiltroHasta('');
    cargarReservas({});
  }

  async function manejarCrearReserva(e) {
    e.preventDefault();
    setError('');
    setExito('');
    setGuardando(true);
    try {
      const payload = {
        clienteId: esGestor && form.clienteId ? Number(form.clienteId) : undefined,
        sedeId: Number(form.sedeId),
        categoriaId: Number(form.categoriaId),
        tecnicoId: esGestor && form.tecnicoId ? Number(form.tecnicoId) : undefined,
        fechaProgramada: form.fechaProgramada,
        franjaHoraria: form.franjaHoraria,
        equipoAfectado: form.equipoAfectado.trim() || undefined,
        observaciones: form.observaciones.trim(),
      };
      const res = await apiClient.post('/reservas', payload);
      const creada = res.data?.data;
      setExito(`Reserva ${creada?.codigo || ''} agendada correctamente y registrada en el historial.`);
      setForm((prev) => ({ ...prev, equipoAfectado: '', observaciones: '', tecnicoId: '' }));
      setMostrarForm(false);
      await cargarReservas({ q: filtroQ.trim(), estado: filtroEstado, desde: filtroDesde, hasta: filtroHasta });
    } catch (err) {
      setError(err.response?.data?.error?.mensaje || 'No se pudo registrar la reserva.');
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarEstadoReserva(reserva, nuevoEstado) {
    setError('');
    setExito('');
    setActualizandoId(reserva.id);
    try {
      const payload = { estado: nuevoEstado };
      if (esGestor && nuevoEstado === 'confirmada' && tecnicoConfirmar[reserva.id]) {
        payload.tecnicoId = Number(tecnicoConfirmar[reserva.id]);
      }
      await apiClient.patch(`/reservas/${reserva.id}/estado`, payload);
      setExito(`Reserva ${reserva.codigo} actualizada a "${ETIQUETA_ESTADO[nuevoEstado] || nuevoEstado}".`);
      await cargarReservas({ q: filtroQ.trim(), estado: filtroEstado, desde: filtroDesde, hasta: filtroHasta });
    } catch (err) {
      setError(err.response?.data?.error?.mensaje || 'No se pudo actualizar el estado de la reserva.');
    } finally {
      setActualizandoId(null);
    }
  }

  return (
    <div className="page-container">
      <div className="page-header-row">
        <div>
          <div className="page-eyebrow">PROGRAMACIÓN Y TRAZABILIDAD</div>
          <h1 className="page-title">Historial de reservas</h1>
          <p className="page-subtitle">
            Agenda visitas técnicas programadas y consulta el historial completo de reservas según tu rol.
          </p>
        </div>
        {puedeCrear && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setError('');
              setMostrarForm((v) => !v);
            }}
          >
            {mostrarForm ? 'Ocultar formulario' : '+ Nueva reserva'}
          </button>
        )}
      </div>

      {/* KPIs resumen */}
      <div className="kpi-grid" style={{ marginBottom: '1.1rem' }}>
        <div className="kpi-card">
          <div className="kpi-label">TOTAL RESERVAS</div>
          <div className="kpi-value">{resumen.total}</div>
          <div className="kpi-sub">Historial visible por rol</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">PENDIENTES</div>
          <div className="kpi-value">{resumen.pendientes}</div>
          <div className="kpi-sub">Por confirmar horario</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">CONFIRMADAS / EN CURSO</div>
          <div className="kpi-value">{resumen.confirmadas + resumen.enCurso}</div>
          <div className="kpi-sub">Programadas activas</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">COMPLETADAS</div>
          <div className="kpi-value">{resumen.completadas}</div>
          <div className="kpi-sub">Canceladas: {resumen.canceladas}</div>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>
          <span>{error}</span>
        </div>
      )}
      {exito && (
        <div className="alert alert-success" role="status" style={{ marginBottom: '1rem' }}>
          <span>{exito}</span>
        </div>
      )}

      {/* Formulario nueva reserva */}
      {mostrarForm && puedeCrear && (
        <div className="card" style={{ marginBottom: '1.2rem' }}>
          <h2 style={{ fontSize: '1.08rem', marginBottom: '0.85rem' }}>Agendar nueva reserva de servicio</h2>
          <form onSubmit={manejarCrearReserva}>
            <div className="registro-grid">
              {esGestor && (
                <div className="form-group">
                  <label className="form-label" htmlFor="res-cliente">Cliente</label>
                  <select
                    id="res-cliente"
                    className="form-control"
                    value={form.clienteId}
                    onChange={(e) => cambiarCliente(e.target.value)}
                    required
                  >
                    <option value="">Seleccionar cliente...</option>
                    {clientes.map((c) => (
                      <option key={c.id} value={c.id}>{c.razonSocial}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="res-sede">Sede</label>
                <select
                  id="res-sede"
                  className="form-control"
                  value={form.sedeId}
                  onChange={(e) => setForm((p) => ({ ...p, sedeId: e.target.value }))}
                  required
                >
                  <option value="">Seleccionar sede...</option>
                  {sedesDisponibles.map((s) => (
                    <option key={s.id} value={s.id}>{s.nombre} ({s.ciudad})</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="res-cat">Categoría de servicio</label>
                <select
                  id="res-cat"
                  className="form-control"
                  value={form.categoriaId}
                  onChange={(e) => setForm((p) => ({ ...p, categoriaId: e.target.value }))}
                  required
                >
                  <option value="">Seleccionar categoría...</option>
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>{c.nombre}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="res-fecha">Fecha programada</label>
                <input
                  id="res-fecha"
                  type="date"
                  className="form-control"
                  min={fechaHoyISO()}
                  value={form.fechaProgramada}
                  onChange={(e) => setForm((p) => ({ ...p, fechaProgramada: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="res-franja">Franja horaria</label>
                <select
                  id="res-franja"
                  className="form-control"
                  value={form.franjaHoraria}
                  onChange={(e) => setForm((p) => ({ ...p, franjaHoraria: e.target.value }))}
                  required
                >
                  {FRANJAS.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>

              {esGestor && (
                <div className="form-group">
                  <label className="form-label" htmlFor="res-tec">Técnico asignado (opcional)</label>
                  <select
                    id="res-tec"
                    className="form-control"
                    value={form.tecnicoId}
                    onChange={(e) => setForm((p) => ({ ...p, tecnicoId: e.target.value }))}
                  >
                    <option value="">Sin asignar (queda Pendiente)</option>
                    {tecnicos.map((t) => (
                      <option key={t.id} value={t.id}>{t.usuario?.nombre || `Técnico #${t.id}`}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="res-equipo">Equipo / recurso (opcional)</label>
                <input
                  id="res-equipo"
                  type="text"
                  className="form-control"
                  value={form.equipoAfectado}
                  onChange={(e) => setForm((p) => ({ ...p, equipoAfectado: e.target.value }))}
                  placeholder="Ej. Chiller piso 2 / Tablero eléctrico"
                />
              </div>
            </div>

            <div className="form-group" style={{ marginTop: '0.25rem' }}>
              <label className="form-label" htmlFor="res-obs">Observaciones del servicio a reservar</label>
              <textarea
                id="res-obs"
                className="form-control"
                rows={2}
                value={form.observaciones}
                onChange={(e) => setForm((p) => ({ ...p, observaciones: e.target.value }))}
                placeholder="Describe el mantenimiento, inspección o instalación programada..."
                required
              />
            </div>

            <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end', marginTop: '0.75rem' }}>
              <button type="button" className="btn btn-outline" onClick={() => setMostrarForm(false)}>
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary" disabled={guardando}>
                {guardando ? 'Guardando reserva...' : 'Confirmar reserva'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filtros del historial */}
      <form className="card filter-bar-grid" onSubmit={manejarBuscar} style={{ marginBottom: '1rem' }}>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Buscar</label>
          <input
            type="text"
            className="form-control"
            value={filtroQ}
            onChange={(e) => setFiltroQ(e.target.value)}
            placeholder="Código RES-, cliente, sede o equipo"
          />
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Estado</label>
          <select className="form-control" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
            <option value="">Todos</option>
            {Object.entries(ETIQUETA_ESTADO).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Desde</label>
          <input type="date" className="form-control" value={filtroDesde} onChange={(e) => setFiltroDesde(e.target.value)} />
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Hasta</label>
          <input type="date" className="form-control" value={filtroHasta} onChange={(e) => setFiltroHasta(e.target.value)} />
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end' }}>
          <button type="submit" className="btn btn-primary">Buscar</button>
          <button type="button" className="btn btn-outline" onClick={limpiarFiltros}>Limpiar</button>
        </div>
      </form>

      {/* Tabla de Historial de Reservas */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Fecha y franja</th>
                <th>Cliente / Sede</th>
                <th>Servicio</th>
                <th>Técnico</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '1.8rem', color: 'var(--text-muted)' }}>
                    Cargando historial de reservas...
                  </td>
                </tr>
              ) : reservas.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '1.8rem', color: 'var(--text-muted)' }}>
                    No existen reservas registradas para los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                reservas.map((r) => {
                  const esFinal = r.estado === 'completada' || r.estado === 'cancelada';
                  return (
                    <tr key={r.id}>
                      <td>
                        <strong>{r.codigo}</strong>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Creada: {new Date(r.creadoEn).toLocaleDateString('es-EC')}
                        </div>
                      </td>
                      <td>
                        <div><strong>{new Date(r.fechaProgramada).toLocaleDateString('es-EC')}</strong></div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{r.franjaHoraria}</div>
                      </td>
                      <td>
                        <div><strong>{r.cliente?.razonSocial}</strong></div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {r.sede?.nombre}{r.equipoAfectado ? ` · ${r.equipoAfectado}` : ''}
                        </div>
                      </td>
                      <td>
                        <div>{r.categoria?.nombre}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', maxWidth: 220 }}>
                          {r.observaciones}
                        </div>
                      </td>
                      <td>
                        {r.tecnico?.usuario?.nombre ? (
                          <span>{r.tecnico.usuario.nombre}</span>
                        ) : esGestor && r.estado === 'pendiente' ? (
                          <select
                            className="form-control"
                            style={{ padding: '0.25rem 0.4rem', fontSize: '0.78rem', minWidth: 130 }}
                            value={tecnicoConfirmar[r.id] || ''}
                            onChange={(e) => setTecnicoConfirmar((p) => ({ ...p, [r.id]: e.target.value }))}
                          >
                            <option value="">Asignar técnico...</option>
                            {tecnicos.map((t) => (
                              <option key={t.id} value={t.id}>{t.usuario?.nombre}</option>
                            ))}
                          </select>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>Por asignar</span>
                        )}
                      </td>
                      <td>
                        <span className={`reserva-badge reserva-badge-${r.estado}`}>
                          {ETIQUETA_ESTADO[r.estado] || r.estado}
                        </span>
                      </td>
                      <td>
                        {esFinal ? (
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Finalizada</span>
                        ) : (
                          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                            {esGestor && r.estado === 'pendiente' && (
                              <button
                                type="button"
                                className="btn btn-primary"
                                style={{ padding: '0.3rem 0.6rem', fontSize: '0.76rem' }}
                                disabled={actualizandoId === r.id}
                                onClick={() => cambiarEstadoReserva(r, 'confirmada')}
                              >
                                Confirmar
                              </button>
                            )}
                            {(esGestor || rol === 'tecnico') && r.estado === 'confirmada' && (
                              <button
                                type="button"
                                className="btn btn-primary"
                                style={{ padding: '0.3rem 0.6rem', fontSize: '0.76rem' }}
                                disabled={actualizandoId === r.id}
                                onClick={() => cambiarEstadoReserva(r, 'en_curso')}
                              >
                                Iniciar
                              </button>
                            )}
                            {(esGestor || rol === 'tecnico') && (r.estado === 'en_curso' || (esGestor && r.estado === 'confirmada')) && (
                              <button
                                type="button"
                                className="btn btn-outline"
                                style={{ padding: '0.3rem 0.6rem', fontSize: '0.76rem' }}
                                disabled={actualizandoId === r.id}
                                onClick={() => cambiarEstadoReserva(r, 'completada')}
                              >
                                Completar
                              </button>
                            )}
                            {(esGestor || rol === 'cliente') && (
                              <button
                                type="button"
                                className="btn btn-outline"
                                style={{ padding: '0.3rem 0.6rem', fontSize: '0.76rem', color: '#b91c1c', borderColor: '#fecaca' }}
                                disabled={actualizandoId === r.id}
                                onClick={() => cambiarEstadoReserva(r, 'cancelada')}
                              >
                                Cancelar
                              </button>
                            )}
                          </div>
                        )}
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
  );
}
