// Pantalla 04/14 — Dashboards Diferenciados por Rol con Datos Reales desde PostgreSQL
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import apiClient, { extraerMensajeError } from '../api/client';

const ESTADO_META = {
  registrada: { label: 'Registrada', color: '#1d5464' },
  aprobada: { label: 'Aprobada', color: '#157a6e' },
  asignada: { label: 'Asignada', color: '#2b6cb0' },
  en_proceso: { label: 'En proceso', color: '#df6a18' },
  pendiente_informacion: { label: 'Pendiente info', color: '#b45309' },
  resuelta: { label: 'Resuelta', color: '#166534' },
  cerrada: { label: 'Cerrada', color: '#4b5553' },
  cancelada: { label: 'Cancelada', color: '#9ca3af' },
};

const ROL_HEADER = {
  administrador: {
    kicker: 'Administrador',
    titulo: 'Dashboard gerencial',
    subtitulo: 'Visión global: volumen de solicitudes, cumplimiento SLA, clientes, técnicos y evolución temporal.',
  },
  coordinador: {
    kicker: 'Coordinador',
    titulo: 'Dashboard operativo',
    subtitulo: 'Cola de trabajo, asignaciones pendientes, vencimientos SLA y disponibilidad de especialistas.',
  },
  tecnico: {
    kicker: 'Técnico especialista',
    titulo: 'Mi panel de trabajo',
    subtitulo: 'Asignaciones propias, prioridades SLA, intervenciones en curso y evidencias técnicas.',
  },
  cliente: {
    kicker: 'Empresa cliente',
    titulo: 'Mi panel de seguimiento',
    subtitulo: 'Solicitudes de tu empresa, avances en tiempo real, plazos SLA y registro de nuevos requerimientos.',
  },
};

function DonutEstados({ items, total }) {
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let acumulado = 0;
  const base = total > 0 ? total : 1;

  return (
    <svg width="154" height="154" viewBox="0 0 154 154" aria-label="Distribución de solicitudes por estado">
      <circle cx="77" cy="77" r={radius} fill="none" stroke="#eceae2" strokeWidth="20" />
      {items.map((item) => {
        if (!item.total) return null;
        const frac = item.total / base;
        const dash = frac * circumference;
        const offset = circumference - acumulado * circumference;
        acumulado += frac;
        const color = ESTADO_META[item.estado]?.color || '#647475';
        return (
          <circle
            key={item.estado}
            cx="77"
            cy="77"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="20"
            strokeDasharray={`${dash} ${circumference - dash}`}
            strokeDashoffset={offset}
            transform="rotate(-90 77 77)"
          />
        );
      })}
      <circle cx="77" cy="77" r="40" fill="#ffffff" />
      <text x="77" y="73" textAnchor="middle" fontSize="22" fontWeight="700" fill="#0f292e" fontFamily="JetBrains Mono">
        {total}
      </text>
      <text x="77" y="90" textAnchor="middle" fontSize="10" fontWeight="600" fill="#647475">
        TOTAL
      </text>
    </svg>
  );
}

export default function DashboardPage() {
  const { usuario } = useAuth();
  const rol = String(usuario?.rol || 'cliente').toLowerCase();
  const headerInfo = ROL_HEADER[rol] || ROL_HEADER.cliente;

  const [indicadores, setIndicadores] = useState(null);
  const [recientes, setRecientes] = useState([]);
  const [prioridades, setPrioridades] = useState([]);
  const [tecnicos, setTecnicos] = useState([]);

  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [prioridadId, setPrioridadId] = useState('');
  const [tecnicoId, setTecnicoId] = useState('');

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function cargarFiltros() {
      try {
        const [rPrio, rTec] = await Promise.all([
          apiClient.get('/prioridades'),
          ['administrador', 'coordinador'].includes(rol)
            ? apiClient.get('/tecnicos')
            : Promise.resolve({ data: { data: [] } }),
        ]);
        setPrioridades(rPrio.data?.data || []);
        setTecnicos(rTec.data?.data || []);
      } catch {
        // silencioso
      }
    }
    cargarFiltros();
  }, [rol]);

  useEffect(() => {
    async function cargarDatos() {
      setCargando(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (desde) params.set('desde', desde);
        if (hasta) params.set('hasta', hasta);
        if (prioridadId) params.set('prioridadId', prioridadId);
        if (tecnicoId) params.set('tecnicoId', tecnicoId);

        const [resInd, resSol] = await Promise.all([
          apiClient.get(`/dashboard/indicadores?${params.toString()}`),
          apiClient.get('/solicitudes?page=1&limit=5'),
        ]);
        setIndicadores(resInd.data?.data || null);
        setRecientes(resSol.data?.data?.solicitudes || []);
      } catch (err) {
        setError(extraerMensajeError(err));
      } finally {
        setCargando(false);
      }
    }
    cargarDatos();
  }, [desde, hasta, prioridadId, tecnicoId]);

  const porEstado = indicadores?.porEstado || [];
  const porPrioridad = indicadores?.porPrioridad || [];
  const cargaPorTecnico = indicadores?.cargaPorTecnico || [];
  const evolucion = indicadores?.evolucionTemporal || [];

  const contarEstados = (nombres) =>
    porEstado.filter((e) => nombres.includes(e.estado)).reduce((acc, item) => acc + (item.total || 0), 0);

  const total = indicadores?.totalSolicitudes ?? 0;
  const cumplimiento = indicadores?.cumplimientoPlazos?.porcentaje ?? 100;
  const tiempoPromedio = indicadores?.tiempoPromedioResolucionHoras ?? 0;
  const porVencer = indicadores?.proximasAVencer ?? 0;
  const vencidas = indicadores?.vencidas ?? 0;
  const porAsignar = contarEstados(['registrada', 'aprobada']);
  const enProceso = contarEstados(['en_proceso']);
  const asignadas = contarEstados(['asignada']);
  const pendientes = contarEstados(['pendiente_informacion']);
  const resueltas = contarEstados(['resuelta', 'cerrada']);
  const tecnicosDisponibles = cargaPorTecnico.filter((t) => t.disponible && t.activas < t.cargaMaxima).length;

  function renderKpisPorRol() {
    if (rol === 'coordinador') {
      return (
        <div className="kpi-grid">
          <div className="kpi-card accent-copper">
            <span className="kpi-label">Por asignar</span>
            <div className="kpi-value">{cargando ? '—' : porAsignar}</div>
            <span className="kpi-meta">Registradas y aprobadas en cola</span>
          </div>
          <div className="kpi-card accent-amber">
            <span className="kpi-label">Próximas a vencer</span>
            <div className="kpi-value" style={{ color: 'var(--warn-text)' }}>{cargando ? '—' : porVencer}</div>
            <span className="kpi-meta">Menos de 4 horas restantes</span>
          </div>
          <div className="kpi-card accent-danger">
            <span className="kpi-label">Vencidas SLA</span>
            <div className="kpi-value" style={{ color: 'var(--danger-text)' }}>{cargando ? '—' : vencidas}</div>
            <span className="kpi-meta">Requieren intervención prioritaria</span>
          </div>
          <div className="kpi-card accent-teal">
            <span className="kpi-label">Técnicos disponibles</span>
            <div className="kpi-value" style={{ color: 'var(--petrol-600)' }}>{cargando ? '—' : tecnicosDisponibles}</div>
            <span className="kpi-meta">De {cargaPorTecnico.length} activos con capacidad</span>
          </div>
        </div>
      );
    }

    if (rol === 'tecnico') {
      return (
        <div className="kpi-grid">
          <div className="kpi-card accent-petrol">
            <span className="kpi-label">Asignadas</span>
            <div className="kpi-value">{cargando ? '—' : asignadas}</div>
            <span className="kpi-meta">Órdenes listas para iniciar</span>
          </div>
          <div className="kpi-card accent-copper">
            <span className="kpi-label">En proceso</span>
            <div className="kpi-value" style={{ color: 'var(--copper-600)' }}>{cargando ? '—' : enProceso}</div>
            <span className="kpi-meta">Intervenciones activas</span>
          </div>
          <div className="kpi-card accent-amber">
            <span className="kpi-label">Pendientes info</span>
            <div className="kpi-value" style={{ color: 'var(--warn-text)' }}>{cargando ? '—' : pendientes}</div>
            <span className="kpi-meta">A la espera de respuesta</span>
          </div>
          <div className="kpi-card accent-ok">
            <span className="kpi-label">Resueltas / cerradas</span>
            <div className="kpi-value" style={{ color: 'var(--ok-text)' }}>{cargando ? '—' : resueltas}</div>
            <span className="kpi-meta">Cumplimiento SLA: {cumplimiento}%</span>
          </div>
        </div>
      );
    }

    if (rol === 'cliente') {
      return (
        <div className="kpi-grid">
          <div className="kpi-card accent-petrol">
            <span className="kpi-label">Mis solicitudes</span>
            <div className="kpi-value">{cargando ? '—' : total}</div>
            <span className="kpi-meta">Total de mi empresa</span>
          </div>
          <div className="kpi-card accent-copper">
            <span className="kpi-label">En proceso / atención</span>
            <div className="kpi-value" style={{ color: 'var(--copper-600)' }}>{cargando ? '—' : asignadas + enProceso}</div>
            <span className="kpi-meta">Atendidas por técnicos</span>
          </div>
          <div className="kpi-card accent-ok">
            <span className="kpi-label">Resueltas</span>
            <div className="kpi-value" style={{ color: 'var(--ok-text)' }}>{cargando ? '—' : resueltas}</div>
            <span className="kpi-meta">Servicios concluidos</span>
          </div>
          <div className="kpi-card accent-teal">
            <span className="kpi-label">Cumplimiento SLA</span>
            <div className="kpi-value" style={{ color: 'var(--petrol-600)' }}>{cargando ? '—' : `${cumplimiento}%`}</div>
            <span className="kpi-meta">Tiempo promedio: {tiempoPromedio} h</span>
          </div>
        </div>
      );
    }

    // Administrador
    return (
      <div className="kpi-grid">
        <div className="kpi-card accent-petrol">
          <span className="kpi-label">Total solicitudes</span>
          <div className="kpi-value">{cargando ? '—' : total}</div>
          <span className="kpi-meta">Según filtros vigentes</span>
        </div>
        <div className="kpi-card accent-ok">
          <span className="kpi-label">Cumplimiento SLA</span>
          <div className="kpi-value" style={{ color: 'var(--ok-text)' }}>{cargando ? '—' : `${cumplimiento}%`}</div>
          <span className="kpi-meta">
            En plazo: {indicadores?.cumplimientoPlazos?.enPlazo ?? 0} &bull; Fuera: {indicadores?.cumplimientoPlazos?.fueraDePlazo ?? 0}
          </span>
        </div>
        <div className="kpi-card accent-teal">
          <span className="kpi-label">Tiempo promedio</span>
          <div className="kpi-value" style={{ color: 'var(--petrol-600)' }}>{cargando ? '—' : `${tiempoPromedio} h`}</div>
          <span className="kpi-meta">Registro hasta resolución</span>
        </div>
        <div className="kpi-card accent-amber">
          <span className="kpi-label">Próximas a vencer</span>
          <div className="kpi-value" style={{ color: 'var(--warn-text)' }}>{cargando ? '—' : porVencer}</div>
          <span className="kpi-meta">Ventana crítica &lt; 4h</span>
        </div>
        <div className="kpi-card accent-danger">
          <span className="kpi-label">Vencidas</span>
          <div className="kpi-value" style={{ color: 'var(--danger-text)' }}>{cargando ? '—' : vencidas}</div>
          <span className="kpi-meta">Plazo SLA superado</span>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-kicker">{headerInfo.kicker}</div>
          <h1 className="page-title">{headerInfo.titulo}</h1>
          <p className="page-subtitle">{headerInfo.subtitulo}</p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          {['administrador', 'coordinador', 'cliente'].includes(rol) && (
            <Link to="/solicitudes/nueva" className="btn btn-primary">
              + Nueva solicitud
            </Link>
          )}
          <Link to="/solicitudes" className="btn btn-outline">
            Ver solicitudes
          </Link>
          {rol === 'coordinador' && (
            <Link to="/asignaciones" className="btn btn-petrol">
              Asignar técnicos
            </Link>
          )}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Filtros de indicadores reales */}
      <div className="card" style={{ padding: '1rem 1.25rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.85rem', alignItems: 'end' }}>
          <div>
            <label className="form-label">Desde fecha</label>
            <input type="date" className="form-control" value={desde} onChange={(e) => setDesde(e.target.value)} />
          </div>
          <div>
            <label className="form-label">Hasta fecha</label>
            <input type="date" className="form-control" value={hasta} onChange={(e) => setHasta(e.target.value)} />
          </div>
          <div>
            <label className="form-label">Prioridad SLA</label>
            <select className="form-control" value={prioridadId} onChange={(e) => setPrioridadId(e.target.value)}>
              <option value="">Todas las prioridades</option>
              {prioridades.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre.toUpperCase()} ({p.plazoHoras}h)
                </option>
              ))}
            </select>
          </div>
          {['administrador', 'coordinador'].includes(rol) && (
            <div>
              <label className="form-label">Técnico asignado</label>
              <select className="form-control" value={tecnicoId} onChange={(e) => setTecnicoId(e.target.value)}>
                <option value="">Todos los técnicos</option>
                {tecnicos.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.usuario?.nombre}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <button
              type="button"
              className="btn btn-outline"
              style={{ width: '100%' }}
              onClick={() => {
                setDesde('');
                setHasta('');
                setPrioridadId('');
                setTecnicoId('');
              }}
            >
              Restablecer filtros
            </button>
          </div>
        </div>
      </div>

      {/* KPIs diferenciados por rol */}
      {renderKpisPorRol()}

      {/* Fila intermedia: Distribución por Estado + Últimas Solicitudes */}
      <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
        <div className="card" style={{ marginBottom: 0 }}>
          <h3 className="card-title">Distribución por estado</h3>
          <p className="card-subtitle">Conteo calculado directamente desde base de datos.</p>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', gap: '1.25rem', flexWrap: 'wrap' }}>
            <DonutEstados items={porEstado} total={total} />
            <div style={{ flex: 1, minWidth: 180, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              {porEstado.map((item) => {
                const meta = ESTADO_META[item.estado] || { label: item.estado, color: '#647475' };
                return (
                  <div key={item.estado} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ width: 10, height: 10, borderRadius: 3, background: meta.color, display: 'inline-block' }} />
                      <span>{meta.label}</span>
                    </span>
                    <strong className="mono">{item.total}</strong>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="card" style={{ marginBottom: 0, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h3 className="card-title">Solicitudes recientes</h3>
            <p className="card-subtitle">Registros visibles según tu alcance de autorización.</p>

            {recientes.length === 0 ? (
              <div className="empty-state" style={{ padding: '1.5rem 0.5rem' }}>
                No existen solicitudes registradas para mostrar.
              </div>
            ) : (
              <div>
                {recientes.map((sol) => {
                  const est = sol.estado?.nombre || 'registrada';
                  return (
                    <div
                      key={sol.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '0.6rem',
                        padding: '0.7rem 0',
                        borderBottom: '1px solid var(--border)',
                      }}
                    >
                      <div style={{ minWidth: 0, flex: '1 1 170px' }}>
                        <div className="mono" style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--petrol-900)' }}>
                          {sol.codigo}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {sol.cliente?.razonSocial} &bull; {sol.categoria?.nombre}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                        <span className={`badge badge-${est}`}>{est.replace('_', ' ')}</span>
                        <Link to={`/solicitudes/${sol.id}`} className="btn btn-outline btn-sm">
                          Ver
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div style={{ marginTop: '0.9rem', textAlign: 'right' }}>
            <Link to="/solicitudes" className="auth-link-btn">
              Ver bandeja completa &rarr;
            </Link>
          </div>
        </div>
      </div>

      {/* Fila inferior: Prioridad + Carga por técnico + Evolución temporal */}
      <div className="grid-2">
        <div className="card" style={{ marginBottom: 0 }}>
          <h3 className="card-title">Distribución por prioridad SLA</h3>
          <p className="card-subtitle">Clasificación según parámetros de tiempo configurados.</p>
          {porPrioridad.map((item) => {
            const pct = total > 0 ? Math.round((item.total / total) * 100) : 0;
            const color =
              item.prioridad === 'critica'
                ? '#b91c1c'
                : item.prioridad === 'alta'
                ? '#df6a18'
                : item.prioridad === 'media'
                ? '#1d5464'
                : '#647475';
            return (
              <div key={item.prioridad} className="bar-row">
                <div className="bar-header">
                  <span style={{ textTransform: 'uppercase', fontWeight: 600, fontSize: '0.8rem' }}>{item.prioridad}</span>
                  <span className="mono" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                    {item.total} ({pct}%)
                  </span>
                </div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${pct}%`, background: color }} />
                </div>
              </div>
            );
          })}

          {['administrador', 'coordinador'].includes(rol) && (
            <>
              <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '1.25rem 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <h3 className="card-title" style={{ marginBottom: 0 }}>Carga activa por técnico</h3>
                <Link to="/tecnicos" className="auth-link-btn" style={{ fontSize: '0.78rem' }}>
                  Gestionar técnicos
                </Link>
              </div>
              {cargaPorTecnico.length === 0 ? (
                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>No hay técnicos activos registrados.</p>
              ) : (
                cargaPorTecnico.map((t) => (
                  <div key={t.tecnicoId} className="bar-row">
                    <div className="bar-header">
                      <span style={{ fontWeight: 600 }}>
                        {t.nombre}{' '}
                        <span className={`badge ${t.disponible ? 'badge-ok' : 'badge-warn'}`} style={{ marginLeft: '0.35rem' }}>
                          {t.disponible ? 'Disponible' : 'No disponible'}
                        </span>
                      </span>
                      <span className="mono" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                        {t.activas} / {t.cargaMaxima} ({t.porcentajeOcupacion}%)
                      </span>
                    </div>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{
                          width: `${Math.min(100, t.porcentajeOcupacion)}%`,
                          background: t.activas >= t.cargaMaxima ? '#b91c1c' : '#157a6e',
                        }}
                      />
                    </div>
                  </div>
                ))
              )}
            </>
          )}
        </div>

        <div className="card" style={{ marginBottom: 0 }}>
          <h3 className="card-title">Evolución temporal (Creadas vs. Cerradas)</h3>
          <p className="card-subtitle">Actividad operativa diaria registrada en PostgreSQL.</p>
          {evolucion.length === 0 ? (
            <div className="empty-state" style={{ padding: '2rem 1rem' }}>
              Sin registros en el periodo consultado.
            </div>
          ) : (
            <div className="table-responsive">
              <table className="sg-table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Creadas</th>
                    <th>Cerradas</th>
                  </tr>
                </thead>
                <tbody>
                  {evolucion.map((ev) => (
                    <tr key={ev.fecha}>
                      <td className="mono" style={{ fontWeight: 600 }}>{ev.fecha}</td>
                      <td><span className="badge badge-info mono">{ev.creadas}</span></td>
                      <td><span className="badge badge-ok mono">{ev.cerradas}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
