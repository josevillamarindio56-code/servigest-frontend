// Pantalla 10/14 — Gestión de Técnicos Especialistas (CRUD, Disponibilidad, Carga e Integridad 409)
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import apiClient, { extraerMensajeError } from '../api/client';

export default function TecnicosPage() {
  const { usuario } = useAuth();
  const esAdmin = usuario?.rol === 'administrador';

  const [tecnicos, setTecnicos] = useState([]);
  const [especialidades, setEspecialidades] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [filtroDisp, setFiltroDisp] = useState('');

  const [mostrarModal, setMostrarModal] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState({
    nombre: '',
    correo: '',
    password: '',
    cargaMaxima: 5,
    disponible: true,
    especialidadesIds: [],
  });

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  async function cargarDatos() {
    setCargando(true);
    setError('');
    try {
      const [rTec, rEsp] = await Promise.all([
        apiClient.get('/tecnicos'),
        apiClient.get('/especialidades?activa=true'),
      ]);
      setTecnicos(rTec.data?.data || []);
      setEspecialidades(rEsp.data?.data || []);
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarDatos();
  }, []);

  function abrirCrear() {
    setEditando(null);
    setForm({
      nombre: '',
      correo: '',
      password: '',
      cargaMaxima: 5,
      disponible: true,
      especialidadesIds: especialidades[0] ? [especialidades[0].id] : [],
    });
    setMostrarModal(true);
  }

  function abrirEditar(t) {
    setEditando(t);
    setForm({
      nombre: t.usuario?.nombre || '',
      correo: t.usuario?.correo || '',
      password: '',
      cargaMaxima: t.cargaMaxima ?? 5,
      disponible: Boolean(t.disponible),
      especialidadesIds: (t.especialidades || []).map((e) => e.id),
    });
    setMostrarModal(true);
  }

  function toggleEspecialidad(idEsp) {
    setForm((prev) => {
      const existe = prev.especialidadesIds.includes(idEsp);
      return {
        ...prev,
        especialidadesIds: existe
          ? prev.especialidadesIds.filter((x) => x !== idEsp)
          : [...prev.especialidadesIds, idEsp],
      };
    });
  }

  async function guardarTecnico(e) {
    e.preventDefault();
    setError('');
    setMensaje('');
    try {
      if (editando) {
        await apiClient.patch(`/tecnicos/${editando.id}`, {
          disponible: form.disponible,
          cargaMaxima: Number(form.cargaMaxima),
          especialidadesIds: form.especialidadesIds,
        });
        setMensaje('Datos del técnico actualizados correctamente.');
      } else {
        await apiClient.post('/tecnicos', {
          nombre: form.nombre.trim(),
          correo: form.correo.trim(),
          password: form.password.trim() || undefined,
          cargaMaxima: Number(form.cargaMaxima),
          disponible: form.disponible,
          especialidadesIds: form.especialidadesIds,
        });
        setMensaje('Técnico especialista registrado correctamente.');
      }
      setMostrarModal(false);
      await cargarDatos();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  async function alternarEstado(t) {
    setError('');
    setMensaje('');
    try {
      await apiClient.patch(`/tecnicos/${t.id}`, { activo: !t.activo });
      setMensaje(`Técnico ${!t.activo ? 'activado' : 'desactivado'} correctamente.`);
      await cargarDatos();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  async function alternarDisponibilidad(t) {
    setError('');
    setMensaje('');
    try {
      await apiClient.patch(`/tecnicos/${t.id}`, { disponible: !t.disponible });
      setMensaje('Disponibilidad actualizada.');
      await cargarDatos();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  async function eliminarTecnico(t) {
    setError('');
    setMensaje('');
    try {
      await apiClient.delete(`/tecnicos/${t.id}`);
      setMensaje('Técnico eliminado correctamente.');
      await cargarDatos();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  const filtrados = tecnicos.filter((t) => {
    if (filtroDisp === 'true' && !t.disponible) return false;
    if (filtroDisp === 'false' && t.disponible) return false;
    if (!busqueda.trim()) return true;
    const q = busqueda.toLowerCase();
    const esps = (t.especialidades || []).map((e) => e.nombre).join(' ').toLowerCase();
    return (
      (t.usuario?.nombre || '').toLowerCase().includes(q) ||
      (t.usuario?.correo || '').toLowerCase().includes(q) ||
      esps.includes(q)
    );
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-kicker">Recursos técnicos</div>
          <h1 className="page-title">Gestión de técnicos</h1>
          <p className="page-subtitle">
            Administración de especialistas, especialidades técnicas, disponibilidad y capacidad de carga activa.
          </p>
        </div>
        {esAdmin && (
          <button type="button" className="btn btn-primary" onClick={abrirCrear}>
            Nuevo técnico
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {mensaje && <div className="alert alert-success">{mensaje}</div>}

      {/* Filtros (Página 10) */}
      <div className="card" style={{ padding: '1rem 1.25rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: '0.85rem', alignItems: 'end' }}>
          <div>
            <label className="form-label">Buscar técnico</label>
            <input
              type="text"
              className="form-control"
              placeholder="Nombre, correo o especialidad"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
          <div>
            <label className="form-label">Disponibilidad</label>
            <select className="form-control" value={filtroDisp} onChange={(e) => setFiltroDisp(e.target.value)}>
              <option value="">Todas</option>
              <option value="true">Disponible</option>
              <option value="false">No disponible</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabla Verde Petróleo (Página 10) */}
      <div className="table-shell">
        <div className="table-responsive">
          <table className="sg-table">
            <thead>
              <tr>
                <th>Técnico</th>
                <th>Especialidades</th>
                <th>Carga</th>
                <th>Disponibilidad</th>
                <th>Estado</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan="6"><div className="skeleton-line" /></td>
                </tr>
              ) : filtrados.length === 0 ? (
                <tr>
                  <td colSpan="6" className="empty-state">No se encontraron técnicos especialistas.</td>
                </tr>
              ) : (
                filtrados.map((t) => {
                  const pct = t.cargaMaxima > 0 ? Math.min(100, Math.round(((t.cargaActual || 0) / t.cargaMaxima) * 100)) : 0;
                  return (
                    <tr key={t.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--petrol-900)' }}>{t.usuario?.nombre}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{t.usuario?.correo}</div>
                      </td>
                      <td>{(t.especialidades || []).map((e) => e.nombre).join(' / ') || 'Sin asignar'}</td>
                      <td style={{ minWidth: 140 }}>
                        <div className="mono" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                          {t.cargaActual ?? 0} / {t.cargaMaxima ?? 5} ({pct}%)
                        </div>
                        <div className="bar-track">
                          <div
                            className="bar-fill"
                            style={{
                              width: `${pct}%`,
                              background: pct >= 90 ? '#b91c1c' : pct >= 60 ? '#b45309' : '#157a6e',
                            }}
                          />
                        </div>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`badge ${t.disponible ? 'badge-ok' : 'badge-warn'}`}
                          style={{ cursor: 'pointer' }}
                          onClick={() => alternarDisponibilidad(t)}
                          title="Clic para cambiar disponibilidad"
                        >
                          {t.disponible ? 'Disponible' : 'No disponible'}
                        </button>
                      </td>
                      <td>
                        <span className={`badge ${t.activo ? 'badge-ok' : 'badge-neutral'}`}>
                          {t.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => abrirEditar(t)}>
                            Editar
                          </button>
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => alternarEstado(t)}>
                            {t.activo ? 'Desactivar' : 'Activar'}
                          </button>
                          {esAdmin && (
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => eliminarTecnico(t)}>
                              Eliminar
                            </button>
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

      {/* Nota de Integridad Referencial (Página 10) */}
      <div className="card" style={{ marginBottom: 0 }}>
        <h4 style={{ fontSize: '0.95rem', marginBottom: '0.35rem' }}>Integridad referencial</h4>
        <div style={{ width: 28, height: 3, background: 'var(--danger-text)', marginBottom: '0.6rem' }} />
        <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
          Cuando existan asignaciones, intervenciones o historial, utiliza Desactivar en lugar de eliminación física. El backend bloquea con conflicto (409) cualquier intento de borrado con relaciones activas para conservar la trazabilidad.
        </p>
      </div>

      {/* Modal Crear / Editar Técnico */}
      {mostrarModal && (
        <div className="modal-backdrop" onClick={() => setMostrarModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.22rem', marginBottom: '1rem' }}>
              {editando ? `Editar técnico: ${editando.usuario?.nombre}` : 'Registrar nuevo técnico especialista'}
            </h3>
            <form onSubmit={guardarTecnico}>
              {!editando && (
                <>
                  <div className="form-group">
                    <label className="form-label">Nombre completo *</label>
                    <input
                      className="form-control"
                      value={form.nombre}
                      onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid-2" style={{ gap: '0.75rem' }}>
                    <div className="form-group">
                      <label className="form-label">Correo institucional *</label>
                      <input
                        type="email"
                        className="form-control"
                        value={form.correo}
                        onChange={(e) => setForm({ ...form, correo: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Contraseña inicial</label>
                      <input
                        type="password"
                        className="form-control"
                        placeholder="Por defecto: 123456"
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="grid-2" style={{ gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Carga máxima simultánea</label>
                  <input
                    type="number"
                    min="1"
                    max="25"
                    className="form-control mono"
                    value={form.cargaMaxima}
                    onChange={(e) => setForm({ ...form, cargaMaxima: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Disponibilidad operativa</label>
                  <select
                    className="form-control"
                    value={String(form.disponible)}
                    onChange={(e) => setForm({ ...form, disponible: e.target.value === 'true' })}
                  >
                    <option value="true">Disponible</option>
                    <option value="false">No disponible</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Especialidades técnicas asignadas</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {especialidades.map((esp) => {
                    const checked = form.especialidadesIds.includes(esp.id);
                    return (
                      <button
                        key={esp.id}
                        type="button"
                        className={`btn btn-sm ${checked ? 'btn-petrol' : 'btn-outline'}`}
                        onClick={() => toggleEspecialidad(esp.id)}
                      >
                        {esp.nombre}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setMostrarModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  {editando ? 'Guardar cambios' : 'Registrar técnico'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
