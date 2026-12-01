// Pantalla 13/14 — Administración de Usuarios y Roles (Exclusivo Administrador)
import React, { useEffect, useState } from 'react';
import apiClient, { extraerMensajeError } from '../api/client';

export default function UsuariosPage() {
  const [usuarios, setUsuarios] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');

  const [mostrarModal, setMostrarModal] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState({
    nombre: '',
    correo: '',
    password: '',
    rol: 'coordinador',
    activo: true,
  });

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  async function cargarUsuarios() {
    setCargando(true);
    setError('');
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (busqueda.trim()) params.set('q', busqueda.trim());
      if (filtroRol) params.set('rol', filtroRol);
      if (filtroEstado !== '') params.set('activo', filtroEstado);

      const res = await apiClient.get(`/usuarios?${params.toString()}`);
      setUsuarios(res.data?.data?.usuarios || []);
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarUsuarios();
  }, [filtroRol, filtroEstado]);

  function abrirCrear() {
    setEditando(null);
    setForm({ nombre: '', correo: '', password: '', rol: 'coordinador', activo: true });
    setMostrarModal(true);
  }

  function abrirEditar(u) {
    setEditando(u);
    setForm({
      nombre: u.nombre || '',
      correo: u.correo || '',
      password: '',
      rol: u.rol?.nombre || 'cliente',
      activo: Boolean(u.activo),
    });
    setMostrarModal(true);
  }

  async function guardarUsuario(e) {
    e.preventDefault();
    setError('');
    setMensaje('');
    try {
      if (editando) {
        const payload = {
          nombre: form.nombre.trim(),
          rol: form.rol,
          activo: form.activo,
        };
        if (form.password.trim()) payload.password = form.password.trim();
        await apiClient.patch(`/usuarios/${editando.id}`, payload);
        setMensaje('Usuario actualizado correctamente.');
      } else {
        await apiClient.post('/usuarios', {
          nombre: form.nombre.trim(),
          correo: form.correo.trim(),
          password: form.password.trim(),
          rol: form.rol,
        });
        setMensaje('Usuario creado correctamente.');
      }
      setMostrarModal(false);
      await cargarUsuarios();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  async function alternarActivo(u) {
    setError('');
    setMensaje('');
    try {
      if (u.activo) {
        await apiClient.delete(`/usuarios/${u.id}`);
        setMensaje(`Usuario "${u.nombre}" desactivado.`);
      } else {
        await apiClient.patch(`/usuarios/${u.id}`, { activo: true });
        setMensaje(`Usuario "${u.nombre}" reactivado.`);
      }
      await cargarUsuarios();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-kicker">Seguridad y control de acceso</div>
          <h1 className="page-title">Usuarios y roles</h1>
          <p className="page-subtitle">
            Acceso exclusivo del Administrador. El rol se asigna en el sistema y nunca se elige desde el inicio de sesión.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={abrirCrear}>
          Nuevo usuario
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {mensaje && <div className="alert alert-success">{mensaje}</div>}

      {/* Filtros (Página 13) */}
      <div className="card" style={{ padding: '1rem 1.25rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr 1fr auto', gap: '0.75rem', alignItems: 'end' }}>
          <div>
            <label className="form-label">Buscar usuario</label>
            <input
              type="text"
              className="form-control"
              placeholder="Nombre o correo"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && cargarUsuarios()}
            />
          </div>
          <div>
            <label className="form-label">Rol</label>
            <select className="form-control" value={filtroRol} onChange={(e) => setFiltroRol(e.target.value)}>
              <option value="">Todos</option>
              <option value="administrador">Administrador</option>
              <option value="coordinador">Coordinador</option>
              <option value="tecnico">Técnico</option>
              <option value="cliente">Cliente</option>
            </select>
          </div>
          <div>
            <label className="form-label">Estado</label>
            <select className="form-control" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
              <option value="">Todos</option>
              <option value="true">Activo</option>
              <option value="false">Inactivo</option>
            </select>
          </div>
          <button type="button" className="btn btn-petrol" onClick={cargarUsuarios}>
            Filtrar
          </button>
        </div>
      </div>

      {/* Tabla de Usuarios (Página 13) */}
      <div className="table-shell">
        <div className="table-responsive">
          <table className="sg-table">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Correo</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan="5"><div className="skeleton-line" /></td>
                </tr>
              ) : usuarios.length === 0 ? (
                <tr>
                  <td colSpan="5" className="empty-state">No se encontraron usuarios con esos filtros.</td>
                </tr>
              ) : (
                usuarios.map((u) => (
                  <tr key={u.id}>
                    <td><strong style={{ color: 'var(--petrol-900)' }}>{u.nombre}</strong></td>
                    <td>{u.correo}</td>
                    <td>
                      <span className="badge badge-info" style={{ textTransform: 'capitalize' }}>
                        {u.rol?.nombre}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${u.activo ? 'badge-ok' : 'badge-danger'}`}>
                        {u.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.45rem' }}>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => abrirEditar(u)}>
                          Editar
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${u.activo ? 'btn-danger' : 'btn-outline'}`}
                          onClick={() => alternarActivo(u)}
                        >
                          {u.activo ? 'Desactivar' : 'Activar'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Matriz de roles (Página 13) */}
      <div className="card" style={{ marginBottom: 0 }}>
        <h4 style={{ fontSize: '0.95rem', marginBottom: '0.35rem' }}>Matriz de roles</h4>
        <div style={{ width: 28, height: 3, background: 'var(--petrol-600)', marginBottom: '0.6rem' }} />
        <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
          <strong>Administrador:</strong> control general de catálogos, SLA y usuarios.{' '}
          <strong>Coordinador:</strong> operación, asignación justificada y reapertura autorizada.{' '}
          <strong>Técnico:</strong> ejecución y resolución de órdenes asignadas.{' '}
          <strong>Cliente:</strong> registro y seguimiento de solicitudes propias. El backend valida el permiso efectivo en cada operación.
        </p>
      </div>

      {/* Modal Crear / Editar Usuario */}
      {mostrarModal && (
        <div className="modal-backdrop" onClick={() => setMostrarModal(false)}>
          <div className="modal-card" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>
              {editando ? `Editar usuario: ${editando.nombre}` : 'Crear nuevo usuario'}
            </h3>
            <form onSubmit={guardarUsuario}>
              <div className="form-group">
                <label className="form-label">Nombre completo *</label>
                <input
                  className="form-control"
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  required
                />
              </div>
              {!editando && (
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
              )}
              <div className="form-group">
                <label className="form-label">
                  {editando ? 'Nueva contraseña (opcional)' : 'Contraseña * (mín. 6 caracteres)'}
                </label>
                <input
                  type="password"
                  className="form-control"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required={!editando}
                  minLength={editando ? undefined : 6}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Rol asignado</label>
                <select className="form-control" value={form.rol} onChange={(e) => setForm({ ...form, rol: e.target.value })}>
                  <option value="administrador">Administrador</option>
                  <option value="coordinador">Coordinador</option>
                  <option value="tecnico">Técnico</option>
                  <option value="cliente">Cliente</option>
                </select>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setMostrarModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  {editando ? 'Guardar cambios' : 'Crear usuario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
