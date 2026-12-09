// Pantalla 12/14 — Catálogos Técnicos y Parámetros Operativos SLA (CRUD Completo + Integridad 409)
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import apiClient, { extraerMensajeError } from '../api/client';

export default function CatalogosPage() {
  const { usuario } = useAuth();
  const esAdmin = usuario?.rol === 'administrador';

  const [especialidades, setEspecialidades] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [prioridades, setPrioridades] = useState([]);

  const [nuevaEsp, setNuevaEsp] = useState('');
  const [nuevaCat, setNuevaCat] = useState({ nombre: '', especialidadId: '' });

  // Edición de Parámetros SLA (Prioridades)
  const [editPrioId, setEditPrioId] = useState(null);
  const [plazoHorasEdit, setPlazoHorasEdit] = useState('');

  // Edición de Categoría
  const [editCat, setEditCat] = useState(null);

  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  async function cargarCatalogos() {
    setError('');
    try {
      const [rEsp, rCat, rPrio] = await Promise.all([
        apiClient.get('/especialidades'),
        apiClient.get('/categorias-servicio'),
        apiClient.get('/prioridades'),
      ]);
      const esps = rEsp.data?.data || [];
      setEspecialidades(esps);
      setCategorias(rCat.data?.data || []);
      setPrioridades(rPrio.data?.data || []);
      if (esps[0] && !nuevaCat.especialidadId) {
        setNuevaCat((prev) => ({ ...prev, especialidadId: String(esps[0].id) }));
      }
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  useEffect(() => {
    cargarCatalogos();
  }, []);

  async function crearEspecialidad(e) {
    e.preventDefault();
    setError('');
    setMensaje('');
    try {
      await apiClient.post('/especialidades', { nombre: nuevaEsp.trim() });
      setNuevaEsp('');
      setMensaje('Especialidad técnica agregada correctamente.');
      await cargarCatalogos();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  async function alternarEspecialidad(esp) {
    setError('');
    setMensaje('');
    try {
      await apiClient.patch(`/especialidades/${esp.id}`, { activa: !esp.activa });
      setMensaje(`Especialidad "${esp.nombre}" ${!esp.activa ? 'activada' : 'desactivada'}.`);
      await cargarCatalogos();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  async function eliminarEspecialidad(esp) {
    setError('');
    setMensaje('');
    try {
      await apiClient.delete(`/especialidades/${esp.id}`);
      setMensaje('Especialidad eliminada.');
      await cargarCatalogos();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  async function guardarPrioridad(idPrio) {
    setError('');
    setMensaje('');
    const horas = Number(plazoHorasEdit);
    if (!horas || horas <= 0) {
      setError('El plazo objetivo debe ser un número entero positivo de horas.');
      return;
    }
    try {
      await apiClient.patch(`/prioridades/${idPrio}`, { plazoHoras: horas });
      setEditPrioId(null);
      setMensaje('Parámetro SLA actualizado correctamente.');
      await cargarCatalogos();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  async function crearCategoria(e) {
    e.preventDefault();
    setError('');
    setMensaje('');
    try {
      await apiClient.post('/categorias-servicio', {
        nombre: nuevaCat.nombre.trim(),
        especialidadId: Number(nuevaCat.especialidadId),
      });
      setNuevaCat((prev) => ({ ...prev, nombre: '' }));
      setMensaje('Categoría de servicio creada correctamente.');
      await cargarCatalogos();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  async function guardarEdicionCategoria(e) {
    e.preventDefault();
    if (!editCat) return;
    setError('');
    setMensaje('');
    try {
      await apiClient.patch(`/categorias-servicio/${editCat.id}`, {
        nombre: editCat.nombre.trim(),
        especialidadId: Number(editCat.especialidadId),
        activa: editCat.activa,
      });
      setEditCat(null);
      setMensaje('Categoría actualizada correctamente.');
      await cargarCatalogos();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  async function alternarCategoria(cat) {
    setError('');
    setMensaje('');
    try {
      await apiClient.patch(`/categorias-servicio/${cat.id}`, { activa: !cat.activa });
      setMensaje(`Categoría "${cat.nombre}" ${!cat.activa ? 'activada' : 'desactivada'}.`);
      await cargarCatalogos();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  async function eliminarCategoria(cat) {
    setError('');
    setMensaje('');
    try {
      await apiClient.delete(`/categorias-servicio/${cat.id}`);
      setMensaje('Categoría eliminada.');
      await cargarCatalogos();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-kicker">Configuración operativa</div>
          <h1 className="page-title">Catálogos técnicos y SLA</h1>
          <p className="page-subtitle">
            Acceso exclusivo del Administrador. Los parámetros configurados alimentan formularios y el cálculo de SLA.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {mensaje && <div className="alert alert-success">{mensaje}</div>}

      {/* Fila superior: Especialidades Técnicas + Parámetros SLA Configurables (Página 12) */}
      <div className="grid-2" style={{ marginBottom: '1.25rem', alignItems: 'start' }}>
        <div className="card" style={{ marginBottom: 0 }}>
          <h3 className="card-title">Especialidades técnicas</h3>
          <p className="card-subtitle">Áreas técnicas válidas para categorías y perfiles de especialistas.</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginBottom: '1rem' }}>
            {especialidades.map((esp) => (
              <div
                key={esp.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                  padding: '0.65rem 0.85rem',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-canvas)',
                }}
              >
                <div style={{ minWidth: 0, flex: '1 1 160px' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--petrol-900)' }}>{esp.nombre}</div>
                  <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    {esp._count?.categorias ?? 0} cat. &bull; {esp._count?.tecnicos ?? 0} téc.
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <span className={`badge ${esp.activa ? 'badge-ok' : 'badge-neutral'}`}>
                    {esp.activa ? 'Activa' : 'Inactiva'}
                  </span>
                  {esAdmin && (
                    <>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => alternarEspecialidad(esp)}>
                        {esp.activa ? 'Desactivar' : 'Activar'}
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => eliminarEspecialidad(esp)}>
                        Eliminar
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          {esAdmin && (
            <form onSubmit={crearEspecialidad} style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
              <input
                type="text"
                className="form-control"
                style={{ flex: '1 1 200px', minWidth: 0 }}
                placeholder="Nueva especialidad (ej. Refrigeración Comercial)"
                value={nuevaEsp}
                onChange={(e) => setNuevaEsp(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-outline">
                Agregar especialidad
              </button>
            </form>
          )}
        </div>

        {/* Parámetros SLA configurables (Página 12) */}
        <div className="card" style={{ marginBottom: 0 }}>
          <h3 className="card-title">Parámetros SLA configurables</h3>
          <p className="card-subtitle">Tiempos objetivo vigentes utilizados por el backend para calcular fechas límite.</p>

          <div className="table-shell" style={{ marginBottom: 0 }}>
            <div className="table-responsive">
              <table className="sg-table">
                <thead>
                  <tr>
                    <th>Prioridad</th>
                    <th>Tiempo objetivo</th>
                    <th>Unidad</th>
                    <th>Estado</th>
                    {esAdmin && <th>Acción</th>}
                  </tr>
                </thead>
                <tbody>
                  {prioridades.map((p) => {
                    const estaEditando = editPrioId === p.id;
                    return (
                      <tr key={p.id}>
                        <td>
                          <strong style={{ textTransform: 'capitalize', color: 'var(--petrol-900)' }}>
                            {p.nombre}
                          </strong>
                        </td>
                        <td className="mono" style={{ fontWeight: 700 }}>
                          {estaEditando ? (
                            <input
                              type="number"
                              min="1"
                              className="form-control mono"
                              style={{ width: 92, padding: '0.3rem 0.5rem' }}
                              value={plazoHorasEdit}
                              onChange={(e) => setPlazoHorasEdit(e.target.value)}
                            />
                          ) : (
                            p.plazoHoras
                          )}
                        </td>
                        <td>Horas</td>
                        <td>
                          <span className="badge badge-ok">Activo</span>
                        </td>
                        {esAdmin && (
                          <td>
                            {estaEditando ? (
                              <div style={{ display: 'flex', gap: '0.35rem' }}>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => guardarPrioridad(p.id)}
                                >
                                  Guardar
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => setEditPrioId(null)}
                                >
                                  Cancelar
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => {
                                  setEditPrioId(p.id);
                                  setPlazoHorasEdit(String(p.plazoHoras));
                                }}
                              >
                                Editar
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Categorías de Servicio (Página 12) */}
      <div className="card" style={{ marginBottom: 0 }}>
        <h3 className="card-title">Categorías de servicio</h3>
        <p className="card-subtitle">Servicios técnicos ofertados, vinculados a su especialidad obligatoria.</p>

        {esAdmin && (
          <form
            onSubmit={crearCategoria}
            style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr auto', gap: '0.75rem', marginBottom: '1rem', alignItems: 'end' }}
          >
            <div>
              <label className="form-label">Nueva categoría</label>
              <input
                type="text"
                className="form-control"
                placeholder="Ej. Mantenimiento de Chillers"
                value={nuevaCat.nombre}
                onChange={(e) => setNuevaCat({ ...nuevaCat, nombre: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="form-label">Especialidad vinculada</label>
              <select
                className="form-control"
                value={nuevaCat.especialidadId}
                onChange={(e) => setNuevaCat({ ...nuevaCat, especialidadId: e.target.value })}
              >
                {especialidades.map((esp) => (
                  <option key={esp.id} value={esp.id}>
                    {esp.nombre}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary">
              Agregar categoría
            </button>
          </form>
        )}

        <div className="table-shell" style={{ marginBottom: '0.75rem' }}>
          <div className="table-responsive">
            <table className="sg-table">
              <thead>
                <tr>
                  <th>Categoría</th>
                  <th>Especialidad vinculada</th>
                  <th>Relaciones</th>
                  <th>Estado</th>
                  {esAdmin && <th>Acción</th>}
                </tr>
              </thead>
              <tbody>
                {categorias.map((c) => (
                  <tr key={c.id}>
                    <td><strong style={{ color: 'var(--petrol-900)' }}>{c.nombre}</strong></td>
                    <td>{c.especialidad?.nombre}</td>
                    <td className="mono">{c._count?.solicitudes ?? 0} solicitud(es)</td>
                    <td>
                      <span className={`badge ${c.activa ? 'badge-ok' : 'badge-neutral'}`}>
                        {c.activa ? 'Activa' : 'Inactiva'}
                      </span>
                    </td>
                    {esAdmin && (
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() =>
                              setEditCat({
                                id: c.id,
                                nombre: c.nombre,
                                especialidadId: String(c.especialidadId),
                                activa: c.activa,
                              })
                            }
                          >
                            Editar
                          </button>
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => alternarCategoria(c)}>
                            {c.activa ? 'Desactivar' : 'Activar'}
                          </button>
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => eliminarCategoria(c)}>
                            Eliminar
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          Los tiempos y catálogos se consultan en vivo desde la configuración vigente en PostgreSQL.
        </p>
      </div>

      {/* Modal Editar Categoría */}
      {editCat && (
        <div className="modal-backdrop" onClick={() => setEditCat(null)}>
          <div className="modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.18rem', marginBottom: '1rem' }}>Editar categoría de servicio</h3>
            <form onSubmit={guardarEdicionCategoria}>
              <div className="form-group">
                <label className="form-label">Nombre de categoría</label>
                <input
                  className="form-control"
                  value={editCat.nombre}
                  onChange={(e) => setEditCat({ ...editCat, nombre: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Especialidad vinculada</label>
                <select
                  className="form-control"
                  value={editCat.especialidadId}
                  onChange={(e) => setEditCat({ ...editCat, especialidadId: e.target.value })}
                >
                  {especialidades.map((esp) => (
                    <option key={esp.id} value={esp.id}>
                      {esp.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setEditCat(null)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Guardar cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
