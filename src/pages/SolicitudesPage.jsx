// Pantalla 05/14 — Listado, Búsqueda Combinada y Paginación de Solicitudes
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import apiClient, { extraerMensajeError } from '../api/client';
import { formatearSlaBadge } from '../utils/formatSla';

export default function SolicitudesPage() {
  const { usuario } = useAuth();
  const rol = String(usuario?.rol || '').toLowerCase();

  const [solicitudes, setSolicitudes] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [page, setPage] = useState(1);

  const [busquedaQ, setBusquedaQ] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [filtroPrioridad, setFiltroPrioridad] = useState('');
  const [filtroPlazo, setFiltroPlazo] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  async function cargarSolicitudes(paginaActual = page) {
    setCargando(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(paginaActual), limit: '10' });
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
      setTotal(d.total ?? (d.solicitudes || []).length);
      setTotalPaginas(d.totalPaginas || 1);
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarSolicitudes(page);
  }, [page, filtroEstado, filtroPrioridad, filtroPlazo, fechaDesde, fechaHasta]);

  function exportarCsv() {
    if (solicitudes.length === 0) return;
    const encabezados = ['Codigo', 'Cliente', 'Sede', 'Servicio', 'Equipo', 'Prioridad', 'Estado', 'FechaLimite'];
    const filas = solicitudes.map((s) => [
      s.codigo,
      s.cliente?.razonSocial || '',
      s.sede?.nombre || '',
      s.categoria?.nombre || '',
      s.equipoAfectado || '',
      s.prioridad?.nombre || '',
      s.estado?.nombre || '',
      s.fechaLimite || '',
    ]);
    const csv = [encabezados, ...filas]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `servigest_solicitudes_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-kicker">Operaciones y seguimiento</div>
          <h1 className="page-title">{['cliente', 'tecnico'].includes(rol) ? 'Mis solicitudes' : 'Solicitudes'}</h1>
          <p className="page-subtitle">
            Filtros, columnas y acciones cambian por rol. Datos visibles siempre limitados por autorización del servidor.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline" onClick={exportarCsv} disabled={solicitudes.length === 0}>
            Exportar CSV
          </button>
          {['administrador', 'coordinador', 'cliente'].includes(rol) && (
            <Link to="/solicitudes/nueva" className="btn btn-primary">
              + Nueva solicitud
            </Link>
          )}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Panel de Filtros Combinados (Página 5) */}
      <div className="card" style={{ padding: '1.1rem 1.25rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr 1fr 1fr 1fr auto', gap: '0.75rem', alignItems: 'end' }}>
          <div>
            <label className="form-label">Buscar</label>
            <input
              type="text"
              className="form-control"
              placeholder="Código, cliente, sede o equipo"
              value={busquedaQ}
              onChange={(e) => setBusquedaQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setPage(1);
                  cargarSolicitudes(1);
                }
              }}
            />
          </div>

          <div>
            <label className="form-label">Estado</label>
            <select
              className="form-control"
              value={filtroEstado}
              onChange={(e) => {
                setFiltroEstado(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Todos</option>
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
            <label className="form-label">Prioridad SLA</label>
            <select
              className="form-control"
              value={filtroPrioridad}
              onChange={(e) => {
                setFiltroPrioridad(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Todas</option>
              <option value="critica">Crítica</option>
              <option value="alta">Alta</option>
              <option value="media">Media</option>
              <option value="baja">Baja</option>
            </select>
          </div>

          <div>
            <label className="form-label">Desde</label>
            <input
              type="date"
              className="form-control"
              value={fechaDesde}
              onChange={(e) => {
                setFechaDesde(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div>
            <label className="form-label">Hasta</label>
            <input
              type="date"
              className="form-control"
              value={fechaHasta}
              onChange={(e) => {
                setFechaHasta(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <button
            type="button"
            className="btn btn-petrol"
            onClick={() => {
              setPage(1);
              cargarSolicitudes(1);
            }}
          >
            Buscar
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: '0.85rem',
            paddingTop: '0.75rem',
            borderTop: '1px solid var(--border)',
            flexWrap: 'wrap',
            gap: '0.65rem',
          }}
        >
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn-sm ${filtroPlazo === '' ? 'btn-petrol' : 'btn-outline'}`}
              onClick={() => {
                setFiltroPlazo('');
                setPage(1);
              }}
            >
              Todos los plazos
            </button>
            <button
              type="button"
              className={`btn btn-sm ${filtroPlazo === 'porVencer' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => {
                setFiltroPlazo(filtroPlazo === 'porVencer' ? '' : 'porVencer');
                setPage(1);
              }}
            >
              Por vencer (&lt;4h)
            </button>
            <button
              type="button"
              className={`btn btn-sm ${filtroPlazo === 'vencidas' ? 'btn-danger' : 'btn-outline'}`}
              onClick={() => {
                setFiltroPlazo(filtroPlazo === 'vencidas' ? '' : 'vencidas');
                setPage(1);
              }}
            >
              Solo vencidas SLA
            </button>
          </div>

          {(busquedaQ || filtroEstado || filtroPrioridad || filtroPlazo || fechaDesde || fechaHasta) && (
            <button
              type="button"
              className="auth-link-btn"
              onClick={() => {
                setBusquedaQ('');
                setFiltroEstado('');
                setFiltroPrioridad('');
                setFiltroPlazo('');
                setFechaDesde('');
                setFechaHasta('');
                setPage(1);
                setTimeout(() => cargarSolicitudes(1), 0);
              }}
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      {/* Tabla con cabecera Verde Petróleo (Página 5) */}
      <div className="table-shell">
        <div className="table-responsive">
          <table className="sg-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Cliente / Sede</th>
                <th>Servicio</th>
                <th>Prioridad</th>
                <th>Estado</th>
                <th>SLA restante</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                [1, 2, 3, 4].map((row) => (
                  <tr key={row}>
                    <td colSpan="7">
                      <div className="skeleton-line" style={{ width: '100%' }} />
                    </td>
                  </tr>
                ))
              ) : solicitudes.length === 0 ? (
                <tr>
                  <td colSpan="7">
                    <div className="empty-state">
                      No se encontraron solicitudes con los criterios seleccionados.
                    </div>
                  </td>
                </tr>
              ) : (
                solicitudes.map((sol) => {
                  const est = sol.estado?.nombre || 'registrada';
                  const prio = sol.prioridad?.nombre || 'media';
                  const sla = formatearSlaBadge(sol);
                  return (
                    <tr key={sol.id}>
                      <td className="mono" style={{ fontWeight: 700, color: 'var(--petrol-900)' }}>
                        {sol.codigo}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--petrol-900)' }}>
                          {sol.cliente?.razonSocial || 'Cliente'}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {sol.sede?.nombre || 'Sede'}
                          {sol.equipoAfectado ? ` · ${sol.equipoAfectado}` : ''}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 500 }}>{sol.categoria?.nombre}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          {sol.categoria?.especialidad?.nombre}
                        </div>
                      </td>
                      <td>
                        <span className={`badge badge-${prio}`} style={{ textTransform: 'capitalize' }}>
                          {prio}
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-${est}`} style={{ textTransform: 'capitalize' }}>
                          {est.replace('_', ' ')}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${sla.clase} mono`}>{sla.texto}</span>
                      </td>
                      <td>
                        <Link to={`/solicitudes/${sol.id}`} className="btn btn-outline btn-sm">
                          Ver
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="pagination-row">
          <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Mostrando {solicitudes.length} de {total} solicitudes &bull; Página {page} de {totalPaginas}
          </span>
          <div className="pagination-btns">
            <button
              type="button"
              className="page-num-btn"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              &lt;
            </button>
            {Array.from({ length: Math.min(totalPaginas, 7) }, (_, i) => i + 1).map((num) => (
              <button
                key={num}
                type="button"
                className={`page-num-btn ${page === num ? 'active' : ''}`}
                onClick={() => setPage(num)}
              >
                {num}
              </button>
            ))}
            <button
              type="button"
              className="page-num-btn"
              disabled={page >= totalPaginas}
              onClick={() => setPage((p) => Math.min(totalPaginas, p + 1))}
            >
              &gt;
            </button>
          </div>
        </div>
      </div>

      {/* Bloques informativos inferiores (Página 5) */}
      <div className="grid-2">
        <div className="card" style={{ marginBottom: 0 }}>
          <h4 style={{ fontSize: '0.94rem', marginBottom: '0.35rem' }}>Variantes por rol</h4>
          <div style={{ width: 28, height: 3, background: 'var(--copper-500)', marginBottom: '0.65rem' }} />
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            Administrador y Coordinador consultan solicitudes generales autorizadas. El Técnico visualiza únicamente órdenes asignadas a su cargo y el Cliente únicamente las solicitudes de su empresa.
          </p>
        </div>
        <div className="card" style={{ marginBottom: 0 }}>
          <h4 style={{ fontSize: '0.94rem', marginBottom: '0.35rem' }}>Estados y cálculo SLA</h4>
          <div style={{ width: 28, height: 3, background: 'var(--petrol-600)', marginBottom: '0.65rem' }} />
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            Prioridad y fecha límite SLA se calculan en el backend con parámetros vigentes y marcas de tiempo reales, garantizando consistencia y auditoría.
          </p>
        </div>
      </div>
    </div>
  );
}
