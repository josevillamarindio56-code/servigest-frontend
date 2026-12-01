// Pantalla 11/14 — Gestión de Empresas Clientes y Sedes (Maestro-Detalle con CRUD Completo)
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import apiClient, { extraerMensajeError } from '../api/client';

export default function ClientesSedesPage() {
  const { usuario } = useAuth();
  const esAdmin = usuario?.rol === 'administrador';

  const [clientes, setClientes] = useState([]);
  const [clienteSelId, setClienteSelId] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  // Modal Cliente
  const [modalCliente, setModalCliente] = useState(false);
  const [editCliente, setEditCliente] = useState(null);
  const [formCli, setFormCli] = useState({
    razonSocial: '',
    identificacion: '',
    telefono: '',
    nombre: '',
    correo: '',
    sedeNombre: 'Matriz',
    sedeDireccion: 'Av. 9 de Octubre, Guayaquil',
    sedeCiudad: 'Guayaquil',
  });

  // Modal Sede
  const [modalSede, setModalSede] = useState(false);
  const [editSede, setEditSede] = useState(null);
  const [formSede, setFormSede] = useState({ nombre: '', direccion: '', ciudad: 'Guayaquil' });

  async function cargarClientes(mantenerSeleccion = true) {
    setCargando(true);
    setError('');
    try {
      const res = await apiClient.get('/clientes');
      const lista = res.data?.data || [];
      setClientes(lista);
      if (!mantenerSeleccion || !clienteSelId) {
        if (lista[0]) setClienteSelId(lista[0].id);
      }
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarClientes(false);
  }, []);

  const clienteSeleccionado = clientes.find((c) => c.id === clienteSelId) || clientes[0] || null;

  function abrirCrearCliente() {
    setEditCliente(null);
    setFormCli({
      razonSocial: '',
      identificacion: '',
      telefono: '',
      nombre: '',
      correo: '',
      sedeNombre: 'Matriz',
      sedeDireccion: 'Av. 9 de Octubre, Guayaquil',
      sedeCiudad: 'Guayaquil',
    });
    setModalCliente(true);
  }

  function abrirEditarCliente(c) {
    setEditCliente(c);
    setFormCli({
      razonSocial: c.razonSocial || '',
      identificacion: c.identificacion || '',
      telefono: c.telefono || '',
      nombre: c.usuario?.nombre || '',
      correo: c.usuario?.correo || '',
      sedeNombre: '',
      sedeDireccion: '',
      sedeCiudad: 'Guayaquil',
    });
    setModalCliente(true);
  }

  async function guardarCliente(e) {
    e.preventDefault();
    setError('');
    setMensaje('');
    try {
      if (editCliente) {
        await apiClient.patch(`/clientes/${editCliente.id}`, {
          razonSocial: formCli.razonSocial.trim(),
          identificacion: formCli.identificacion.trim(),
          telefono: formCli.telefono.trim() || null,
        });
        setMensaje('Empresa cliente actualizada correctamente.');
      } else {
        await apiClient.post('/clientes', {
          razonSocial: formCli.razonSocial.trim(),
          identificacion: formCli.identificacion.trim(),
          telefono: formCli.telefono.trim() || undefined,
          nombre: formCli.nombre.trim(),
          correo: formCli.correo.trim(),
          sedeInicial: {
            nombre: formCli.sedeNombre.trim() || 'Matriz',
            direccion: formCli.sedeDireccion.trim() || 'Guayaquil',
            ciudad: formCli.sedeCiudad.trim() || 'Guayaquil',
          },
        });
        setMensaje('Empresa cliente y sede inicial registradas correctamente.');
      }
      setModalCliente(false);
      await cargarClientes(true);
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  async function alternarActivoCliente(c) {
    setError('');
    setMensaje('');
    try {
      await apiClient.patch(`/clientes/${c.id}`, { activo: !c.activo });
      setMensaje(`Empresa ${!c.activo ? 'activada' : 'desactivada'}.`);
      await cargarClientes(true);
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  async function eliminarCliente(c) {
    setError('');
    setMensaje('');
    try {
      await apiClient.delete(`/clientes/${c.id}`);
      setMensaje('Empresa eliminada.');
      await cargarClientes(false);
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  function abrirCrearSede() {
    setEditSede(null);
    setFormSede({ nombre: '', direccion: '', ciudad: 'Guayaquil' });
    setModalSede(true);
  }

  function abrirEditarSede(s) {
    setEditSede(s);
    setFormSede({ nombre: s.nombre, direccion: s.direccion, ciudad: s.ciudad || 'Guayaquil' });
    setModalSede(true);
  }

  async function guardarSede(e) {
    e.preventDefault();
    if (!clienteSeleccionado) return;
    setError('');
    setMensaje('');
    try {
      if (editSede) {
        await apiClient.patch(`/sedes/${editSede.id}`, {
          nombre: formSede.nombre.trim(),
          direccion: formSede.direccion.trim(),
          ciudad: formSede.ciudad.trim() || 'Guayaquil',
        });
        setMensaje('Sede actualizada correctamente.');
      } else {
        await apiClient.post(`/clientes/${clienteSeleccionado.id}/sedes`, {
          nombre: formSede.nombre.trim(),
          direccion: formSede.direccion.trim(),
          ciudad: formSede.ciudad.trim() || 'Guayaquil',
        });
        setMensaje('Sede agregada correctamente.');
      }
      setModalSede(false);
      await cargarClientes(true);
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  async function alternarActivaSede(s) {
    setError('');
    setMensaje('');
    try {
      await apiClient.patch(`/sedes/${s.id}`, { activa: !s.activa });
      setMensaje(`Sede ${!s.activa ? 'activada' : 'desactivada'}.`);
      await cargarClientes(true);
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  async function eliminarSede(s) {
    setError('');
    setMensaje('');
    try {
      await apiClient.delete(`/sedes/${s.id}`);
      setMensaje('Sede eliminada.');
      await cargarClientes(true);
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-kicker">Directorio corporativo</div>
          <h1 className="page-title">Clientes y sedes</h1>
          <p className="page-subtitle">
            Administración de empresas clientes, RUC único, vigencia de registros y múltiples sedes operativas.
          </p>
        </div>
        {esAdmin && (
          <button type="button" className="btn btn-primary" onClick={abrirCrearCliente}>
            Nueva empresa
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {mensaje && <div className="alert alert-success">{mensaje}</div>}

      {/* Tabla principal de Empresas Clientes (Página 11) */}
      <div className="table-shell">
        <div className="table-responsive">
          <table className="sg-table">
            <thead>
              <tr>
                <th>Empresa</th>
                <th>Identificación</th>
                <th>Contacto</th>
                <th>Sedes</th>
                <th>Estado</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan="6"><div className="skeleton-line" /></td>
                </tr>
              ) : clientes.length === 0 ? (
                <tr>
                  <td colSpan="6" className="empty-state">No hay empresas clientes registradas.</td>
                </tr>
              ) : (
                clientes.map((c) => {
                  const sel = clienteSeleccionado?.id === c.id;
                  return (
                    <tr key={c.id} className={sel ? 'row-selected' : ''}>
                      <td>
                        <strong style={{ color: 'var(--petrol-900)' }}>{c.razonSocial}</strong>
                      </td>
                      <td className="mono">{c.identificacion}</td>
                      <td>
                        <div>{c.usuario?.nombre}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {c.usuario?.correo}
                          {c.telefono ? ` · ${c.telefono}` : ''}
                        </div>
                      </td>
                      <td className="mono" style={{ fontWeight: 700 }}>{(c.sedes || []).length}</td>
                      <td>
                        <span className={`badge ${c.activo ? 'badge-ok' : 'badge-neutral'}`}>
                          {c.activo ? 'Activa' : 'Inactiva'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className={`btn btn-sm ${sel ? 'btn-petrol' : 'btn-outline'}`}
                            onClick={() => setClienteSelId(c.id)}
                          >
                            Ver sedes
                          </button>
                          {esAdmin && (
                            <>
                              <button type="button" className="btn btn-outline btn-sm" onClick={() => abrirEditarCliente(c)}>
                                Editar
                              </button>
                              <button type="button" className="btn btn-outline btn-sm" onClick={() => alternarActivoCliente(c)}>
                                {c.activo ? 'Desactivar' : 'Activar'}
                              </button>
                              <button type="button" className="btn btn-danger btn-sm" onClick={() => eliminarCliente(c)}>
                                Eliminar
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

      {/* Subpanel inferior: Sedes de la empresa seleccionada (Página 11) */}
      <div className="card" style={{ marginBottom: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h3 className="card-title" style={{ marginBottom: 0 }}>
              Sedes de la empresa seleccionada{clienteSeleccionado ? `: ${clienteSeleccionado.razonSocial}` : ''}
            </h3>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              Ubicaciones autorizadas para registrar solicitudes de mantenimiento.
            </p>
          </div>
          {esAdmin && clienteSeleccionado && (
            <button type="button" className="btn btn-petrol btn-sm" onClick={abrirCrearSede}>
              + Nueva sede
            </button>
          )}
        </div>

        <div className="table-shell" style={{ marginBottom: 0 }}>
          <div className="table-responsive">
            <table className="sg-table">
              <thead>
                <tr>
                  <th>Sede</th>
                  <th>Ciudad</th>
                  <th>Dirección</th>
                  <th>Estado</th>
                  {esAdmin && <th>Acción</th>}
                </tr>
              </thead>
              <tbody>
                {!clienteSeleccionado || (clienteSeleccionado.sedes || []).length === 0 ? (
                  <tr>
                    <td colSpan={esAdmin ? 5 : 4} className="empty-state">
                      Esta empresa aún no tiene sedes registradas.
                    </td>
                  </tr>
                ) : (
                  clienteSeleccionado.sedes.map((s) => (
                    <tr key={s.id}>
                      <td><strong style={{ color: 'var(--petrol-900)' }}>{s.nombre}</strong></td>
                      <td>{s.ciudad || 'Guayaquil'}</td>
                      <td>{s.direccion}</td>
                      <td>
                        <span className={`badge ${s.activa ? 'badge-ok' : 'badge-neutral'}`}>
                          {s.activa ? 'Activa' : 'Inactiva'}
                        </span>
                      </td>
                      {esAdmin && (
                        <td>
                          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => abrirEditarSede(s)}>
                              Editar
                            </button>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => alternarActivaSede(s)}>
                              {s.activa ? 'Desactivar' : 'Activar'}
                            </button>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => eliminarSede(s)}>
                              Eliminar
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal Crear / Editar Empresa Cliente */}
      {modalCliente && (
        <div className="modal-backdrop" onClick={() => setModalCliente(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.22rem', marginBottom: '1rem' }}>
              {editCliente ? 'Editar empresa cliente' : 'Registrar nueva empresa cliente'}
            </h3>
            <form onSubmit={guardarCliente}>
              <div className="grid-2" style={{ gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Razón social *</label>
                  <input
                    className="form-control"
                    value={formCli.razonSocial}
                    onChange={(e) => setFormCli({ ...formCli, razonSocial: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">RUC / Identificación *</label>
                  <input
                    className="form-control mono"
                    value={formCli.identificacion}
                    onChange={(e) => setFormCli({ ...formCli, identificacion: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Teléfono de contacto</label>
                <input
                  className="form-control"
                  placeholder="04-2550000"
                  value={formCli.telefono}
                  onChange={(e) => setFormCli({ ...formCli, telefono: e.target.value })}
                />
              </div>

              {!editCliente && (
                <>
                  <div className="grid-2" style={{ gap: '0.75rem' }}>
                    <div className="form-group">
                      <label className="form-label">Nombre usuario contacto *</label>
                      <input
                        className="form-control"
                        value={formCli.nombre}
                        onChange={(e) => setFormCli({ ...formCli, nombre: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Correo de acceso *</label>
                      <input
                        type="email"
                        className="form-control"
                        value={formCli.correo}
                        onChange={(e) => setFormCli({ ...formCli, correo: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="grid-2" style={{ gap: '0.75rem' }}>
                    <div className="form-group">
                      <label className="form-label">Sede inicial *</label>
                      <input
                        className="form-control"
                        value={formCli.sedeNombre}
                        onChange={(e) => setFormCli({ ...formCli, sedeNombre: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Ciudad</label>
                      <input
                        className="form-control"
                        value={formCli.sedeCiudad}
                        onChange={(e) => setFormCli({ ...formCli, sedeCiudad: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Dirección de la sede inicial *</label>
                    <input
                      className="form-control"
                      value={formCli.sedeDireccion}
                      onChange={(e) => setFormCli({ ...formCli, sedeDireccion: e.target.value })}
                      required
                    />
                  </div>
                </>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setModalCliente(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  {editCliente ? 'Guardar cambios' : 'Registrar empresa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Crear / Editar Sede */}
      {modalSede && (
        <div className="modal-backdrop" onClick={() => setModalSede(false)}>
          <div className="modal-card" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>
              {editSede ? 'Editar sede' : `Nueva sede para ${clienteSeleccionado?.razonSocial}`}
            </h3>
            <form onSubmit={guardarSede}>
              <div className="form-group">
                <label className="form-label">Nombre de la sede *</label>
                <input
                  className="form-control"
                  placeholder="Ej. Sucursal Norte / Planta Durán"
                  value={formSede.nombre}
                  onChange={(e) => setFormSede({ ...formSede, nombre: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Ciudad</label>
                <input
                  className="form-control"
                  value={formSede.ciudad}
                  onChange={(e) => setFormSede({ ...formSede, ciudad: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Dirección *</label>
                <input
                  className="form-control"
                  placeholder="Av. Francisco de Orellana, Guayaquil"
                  value={formSede.direccion}
                  onChange={(e) => setFormSede({ ...formSede, direccion: e.target.value })}
                  required
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setModalSede(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  {editSede ? 'Guardar cambios' : 'Agregar sede'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
