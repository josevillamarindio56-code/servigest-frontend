// Dashboard Gerencial e Indicadores de Nivel de Servicio (SLA)
// (I3 - Rubén García & I4 - Jonathan Vergara - Semana 2)
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import apiClient, { extraerMensajeError } from '../api/client';

export default function DashboardPage() {
  const { usuario } = useAuth();
  const [indicadores, setIndicadores] = useState(null);
  const [prioridades, setPrioridades] = useState([]);
  const [tecnicos, setTecnicos] = useState([]);

  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [prioridadId, setPrioridadId] = useState('');
  const [tecnicoId, setTecnicoId] = useState('');

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  async function cargarIndicadores() {
    setCargando(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (desde) params.set('desde', desde);
      if (hasta) params.set('hasta', hasta);
      if (prioridadId) params.set('prioridadId', prioridadId);
      if (tecnicoId) params.set('tecnicoId', tecnicoId);

      const res = await apiClient.get(`/dashboard/indicadores?${params.toString()}`);
      setIndicadores(res.data?.data || null);
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    async function cargarCatalogosFiltro() {
      try {
        const [resPrio, resTec] = await Promise.all([
          apiClient.get('/prioridades'),
          ['administrador', 'coordinador'].includes(usuario?.rol)
            ? apiClient.get('/tecnicos')
            : Promise.resolve({ data: { data: [] } }),
        ]);
        setPrioridades(resPrio.data?.data || []);
        setTecnicos(resTec.data?.data || []);
      } catch (_) {}
    }
    cargarCatalogosFiltro();
  }, [usuario?.rol]);

  useEffect(() => {
    cargarIndicadores();
  }, [desde, hasta, prioridadId, tecnicoId]);

  const total = indicadores?.totalSolicitudes ?? 0;
  const cumplimiento = indicadores?.cumplimientoPlazos?.porcentaje ?? 100;
  const tiempoPromedio = indicadores?.tiempoPromedioResolucionHoras ?? 0;
  const porVencer = indicadores?.proximasAVencer ?? 0;
  const vencidas = indicadores?.vencidas ?? 0;

  const porEstado = indicadores?.porEstado || [];
  const porPrioridad = indicadores?.porPrioridad || [];
  const cargaPorTecnico = indicadores?.cargaPorTecnico || [];
  const evolucion = indicadores?.evolucionTemporal || [];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Dashboard Gerencial de Servicios Técnicos</h1>
          <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
            Indicadores calculados en tiempo real desde PostgreSQL ({usuario?.rol?.toUpperCase()}).
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem' }}>
          <Link to="/solicitudes" className="btn btn-primary">
            Gestionar Solicitudes
          </Link>
          {['administrador', 'coordinador'].includes(usuario?.rol) && (
            <Link to="/catalogos" className="btn btn-outline">
              Catálogos y Directorio
            </Link>
          )}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Barra de filtros del Dashboard */}
      <div className="card" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div>
          <label className="form-label">Desde fecha</label>
          <input type="date" className="form-control" value={desde} onChange={(e) => setDesde(e.target.value)} />
        </div>
        <div>
          <label className="form-label">Hasta fecha</label>
          <input type="date" className="form-control" value={hasta} onChange={(e) => setHasta(e.target.value)} />
        </div>
        <div>
          <label className="form-label">Prioridad</label>
          <select className="form-control" value={prioridadId} onChange={(e) => setPrioridadId(e.target.value)}>
            <option value="">Todas las prioridades</option>
            {prioridades.map((p) => (
              <option key={p.id} value={p.id}>{p.nombre.toUpperCase()} ({p.plazoHoras}h)</option>
            ))}
          </select>
        </div>
        {['administrador', 'coordinador'].includes(usuario?.rol) && (
          <div>
            <label className="form-label">Técnico asignado</label>
            <select className="form-control" value={tecnicoId} onChange={(e) => setTecnicoId(e.target.value)}>
              <option value="">Todos los técnicos</option>
              {tecnicos.map((t) => (
                <option key={t.id} value={t.id}>{t.usuario?.nombre}</option>
              ))}
            </select>
          </div>
        )}
        <button
          type="button"
          className="btn btn-outline"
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

      {/* Tarjetas de métricas principales (KPIs) */}
      <div className="grid-cards">
        <div className="stat-card" style={{ borderLeftColor: '#1e3a8a' }}>
          <div className="stat-label">Total Solicitudes</div>
          <div className="stat-value">{cargando ? '...' : total}</div>
          <div className="stat-sub">Según filtros y permisos del rol</div>
        </div>

        <div className="stat-card" style={{ borderLeftColor: '#15803d' }}>
          <div className="stat-label">Cumplimiento de Plazos (SLA)</div>
          <div className="stat-value" style={{ color: '#15803d' }}>
            {cargando ? '...' : `${cumplimiento}%`}
          </div>
          <div className="stat-sub">
            En plazo: {indicadores?.cumplimientoPlazos?.enPlazo ?? 0} | Fuera: {indicadores?.cumplimientoPlazos?.fueraDePlazo ?? 0}
          </div>
        </div>

        <div className="stat-card" style={{ borderLeftColor: '#2563eb' }}>
          <div className="stat-label">Tiempo Promedio Resolución</div>
          <div className="stat-value" style={{ color: '#2563eb' }}>
            {cargando ? '...' : `${tiempoPromedio} h`}
          </div>
          <div className="stat-sub">Desde registro hasta cierre</div>
        </div>

        <div className="stat-card" style={{ borderLeftColor: '#b45309' }}>
          <div className="stat-label">Próximas a Vencer</div>
          <div className="stat-value" style={{ color: '#b45309' }}>{cargando ? '...' : porVencer}</div>
          <div className="stat-sub">Menos de 4 horas restantes</div>
        </div>

        <div className="stat-card" style={{ borderLeftColor: '#dc2626' }}>
          <div className="stat-label">Solicitudes Vencidas</div>
          <div className="stat-value" style={{ color: '#dc2626' }}>{cargando ? '...' : vencidas}</div>
          <div className="stat-sub">Requieren atención prioritaria</div>
        </div>
      </div>

      {/* Gráficos de distribución por Estado y Prioridad */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.25rem', marginBottom: '1.25rem' }}>
        <div className="card" style={{ marginBottom: 0 }}>
          <h3 style={{ fontSize: '1.02rem', marginBottom: '1rem' }}>Distribución de Solicitudes por Estado</h3>
          {porEstado.map((item) => {
            const pct = total > 0 ? Math.round((item.total / total) * 100) : 0;
            return (
              <div key={item.estado} className="bar-row">
                <div className="bar-header">
                  <span style={{ textTransform: 'capitalize' }}>{item.estado.replace('_', ' ')}</span>
                  <strong>{item.total} ({pct}%)</strong>
                </div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>

        <div className="card" style={{ marginBottom: 0 }}>
          <h3 style={{ fontSize: '1.02rem', marginBottom: '1rem' }}>Distribución por Nivel de Prioridad</h3>
          {porPrioridad.map((item) => {
            const pct = total > 0 ? Math.round((item.total / total) * 100) : 0;
            const color =
              item.prioridad === 'critica'
                ? '#dc2626'
                : item.prioridad === 'alta'
                ? '#d97706'
                : item.prioridad === 'media'
                ? '#2563eb'
                : '#475569';
            return (
              <div key={item.prioridad} className="bar-row">
                <div className="bar-header">
                  <span style={{ textTransform: 'uppercase' }}>{item.prioridad}</span>
                  <strong>{item.total} ({pct}%)</strong>
                </div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${pct}%`, background: color }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Carga de trabajo por técnico y evolución temporal */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.25rem' }}>
        <div className="card">
          <h3 style={{ fontSize: '1.02rem', marginBottom: '0.85rem' }}>Capacidad y Carga Activa por Técnico</h3>
          {cargaPorTecnico.length === 0 ? (
            <p style={{ color: '#64748b', fontSize: '0.88rem' }}>No hay técnicos activos registrados.</p>
          ) : (
            cargaPorTecnico.map((t) => (
              <div key={t.tecnicoId} className="bar-row" style={{ marginBottom: '0.9rem' }}>
                <div className="bar-header">
                  <span>
                    <strong>{t.nombre}</strong>{' '}
                    <span className={`badge ${t.disponible ? 'badge-ok' : 'badge-danger'}`} style={{ marginLeft: '0.35rem' }}>
                      {t.disponible ? 'Disponible' : 'No disponible'}
                    </span>
                  </span>
                  <span>
                    <strong>{t.activas} / {t.cargaMaxima}</strong> ({t.porcentajeOcupacion}%)
                  </span>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{
                      width: `${Math.min(100, t.porcentajeOcupacion)}%`,
                      background: t.activas >= t.cargaMaxima ? '#dc2626' : '#15803d',
                    }}
                  />
                </div>
                {t.especialidades?.length > 0 && (
                  <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem' }}>
                    Especialidades: {t.especialidades.join(', ')}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <div className="card">
          <h3 style={{ fontSize: '1.02rem', marginBottom: '0.85rem' }}>Evolución Temporal (Creadas vs. Cerradas)</h3>
          {evolucion.length === 0 ? (
            <p style={{ color: '#64748b', fontSize: '0.88rem' }}>Sin registros en el periodo consultado.</p>
          ) : (
            <div className="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Solicitudes Creadas</th>
                    <th>Solicitudes Cerradas</th>
                  </tr>
                </thead>
                <tbody>
                  {evolucion.map((ev) => (
                    <tr key={ev.fecha}>
                      <td><strong>{ev.fecha}</strong></td>
                      <td><span className="badge badge-rol">{ev.creadas}</span></td>
                      <td><span className="badge badge-ok">{ev.cerradas}</span></td>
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
