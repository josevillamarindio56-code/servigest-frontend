// Gestión de Catálogos, Clientes, Técnicos y Usuarios (I3 Rubén García, I4 Jonathan Vergara, I1 José Villamar)
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import apiClient, { extraerMensajeError } from '../api/client';

export default function CatalogosPage() {
  const { usuario } = useAuth();
  const esAdmin = usuario?.rol === 'administrador';

  const [tab, setTab] = useState('especialidades');
  const [especialidades, setEspecialidades] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [tecnicos, setTecnicos] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  // Formularios rápidos
  const [nuevaEsp, setNuevaEsp] = useState('');
  const [nuevaCat, setNuevaCat] = useState({ nombre: '', especialidadId: '' });
  const [nuevoCli, setNuevoCli] = useState({ nombre: '', correo: '', razonSocial: '', identificacion: '', telefono: '' });
  const [nuevoTec, setNuevoTec] = useState({ nombre: '', correo: '', cargaMaxima: 5, especialidadId: '' });

  async function cargarDatos() {
    setError('');
    try {
      const [rEsp, rCat, rCli, rTec] = await Promise.all([
        apiClient.get('/especialidades'),
        apiClient.get('/categorias-servicio'),
        apiClient.get('/clientes'),
        apiClient.get('/tecnicos'),
      ]);
      const esps = rEsp.data?.data || [];
      setEspecialidades(esps);
      setCategorias(rCat.data?.data || []);
      setClientes(rCli.data?.data || []);
      setTecnicos(rTec.data?.data || []);
      if (esps[0] && !nuevaCat.especialidadId) {
        setNuevaCat((c) => ({ ...c, especialidadId: esps[0].id }));
        setNuevoTec((t) => ({ ...t, especialidadId: esps[0].id }));
      }

      if (esAdmin) {
        const rUsu = await apiClient.get('/usuarios');
        setUsuarios(rUsu.data?.data?.usuarios || []);
      }
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  useEffect(() => {
    cargarDatos();
  }, []);

  async function crearEspecialidad(e) {
    e.preventDefault();
    setError('');
    setMensaje('');
    try {
      await apiClient.post('/especialidades', { nombre: nuevaEsp });
      setNuevaEsp('');
      setMensaje('Especialidad creada correctamente.');
      cargarDatos();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  async function eliminarEspecialidad(id) {
    setError('');
    setMensaje('');
    try {
      await apiClient.delete(`/especialidades/${id}`);
      setMensaje('Especialidad eliminada.');
      cargarDatos();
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
        nombre: nuevaCat.nombre,
        especialidadId: Number(nuevaCat.especialidadId),
      });
      setNuevaCat({ ...nuevaCat, nombre: '' });
      setMensaje('Categoría creada correctamente.');
      cargarDatos();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  async function crearCliente(e) {
    e.preventDefault();
    setError('');
    setMensaje('');
    try {
      await apiClient.post('/clientes', {
        ...nuevoCli,
        sedeInicial: { nombre: 'Matriz', direccion: 'Guayaquil Centro' },
      });
      setNuevoCli({ nombre: '', correo: '', razonSocial: '', identificacion: '', telefono: '' });
      setMensaje('Cliente y sede inicial registrados.');
      cargarDatos();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  async function crearTecnico(e) {
    e.preventDefault();
    setError('');
    setMensaje('');
    try {
      await apiClient.post('/tecnicos', {
        nombre: nuevoTec.nombre,
        correo: nuevoTec.correo,
        cargaMaxima: Number(nuevoTec.cargaMaxima),
        especialidadesIds: nuevoTec.especialidadId ? [Number(nuevoTec.especialidadId)] : [],
      });
      setNuevoTec({ ...nuevoTec, nombre: '', correo: '' });
      setMensaje('Técnico registrado correctamente.');
      cargarDatos();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  return (
    <div>
      <h1 style={{ fontSize: '1.45rem', marginBottom: '0.25rem' }}>Catálogos, Clientes, Técnicos y Usuarios</h1>
      <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '1rem' }}>
        Validación de duplicados (409) y protección de integridad referencial en borrados.
      </p>

      {error && <div className="alert alert-error">{error}</div>}
      {mensaje && <div className="alert alert-success">{mensaje}</div>}

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        <button type="button" className={`btn ${tab === 'especialidades' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('especialidades')}>
          Especialidades ({especialidades.length})
        </button>
        <button type="button" className={`btn ${tab === 'categorias' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('categorias')}>
          Categorías ({categorias.length})
        </button>
        <button type="button" className={`btn ${tab === 'clientes' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('clientes')}>
          Clientes y Sedes ({clientes.length})
        </button>
        <button type="button" className={`btn ${tab === 'tecnicos' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('tecnicos')}>
          Técnicos ({tecnicos.length})
        </button>
        {esAdmin && (
          <button type="button" className={`btn ${tab === 'usuarios' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('usuarios')}>
            Usuarios ({usuarios.length})
          </button>
        )}
      </div>

      {tab === 'especialidades' && (
        <div className="card">
          {esAdmin && (
            <form onSubmit={crearEspecialidad} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
              <input
                type="text"
                className="form-control"
                placeholder="Nueva especialidad (ej. Refrigeración Comercial)"
                value={nuevaEsp}
                onChange={(e) => setNuevaEsp(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary">Agregar</button>
            </form>
          )}
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th>Categorías / Técnicos</th>
                <th>Estado</th>
                {esAdmin && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {especialidades.map((e) => (
                <tr key={e.id}>
                  <td>{e.id}</td>
                  <td><strong>{e.nombre}</strong></td>
                  <td>{e._count?.categorias || 0} cat. / {e._count?.tecnicos || 0} téc.</td>
                  <td><span className={`badge ${e.activa ? 'badge-ok' : 'badge-neutral'}`}>{e.activa ? 'Activa' : 'Inactiva'}</span></td>
                  {esAdmin && (
                    <td>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => eliminarEspecialidad(e.id)}>
                        Eliminar
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'categorias' && (
        <div className="card">
          {esAdmin && (
            <form onSubmit={crearCategoria} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
              <input
                type="text"
                className="form-control"
                style={{ flex: 1 }}
                placeholder="Nombre de categoría"
                value={nuevaCat.nombre}
                onChange={(e) => setNuevaCat({ ...nuevaCat, nombre: e.target.value })}
                required
              />
              <select
                className="form-control"
                style={{ width: 240 }}
                value={nuevaCat.especialidadId}
                onChange={(e) => setNuevaCat({ ...nuevaCat, especialidadId: e.target.value })}
              >
                {especialidades.map((esp) => (
                  <option key={esp.id} value={esp.id}>{esp.nombre}</option>
                ))}
              </select>
              <button type="submit" className="btn btn-primary">Agregar Categoría</button>
            </form>
          )}
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Categoría</th>
                <th>Especialidad</th>
                <th>Solicitudes</th>
              </tr>
            </thead>
            <tbody>
              {categorias.map((c) => (
                <tr key={c.id}>
                  <td>{c.id}</td>
                  <td><strong>{c.nombre}</strong></td>
                  <td>{c.especialidad?.nombre}</td>
                  <td>{c._count?.solicitudes || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'clientes' && (
        <div className="card">
          {esAdmin && (
            <form onSubmit={crearCliente} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.5rem', marginBottom: '1rem' }}>
              <input className="form-control" placeholder="Razón Social *" value={nuevoCli.razonSocial} onChange={(e) => setNuevoCli({ ...nuevoCli, razonSocial: e.target.value })} required />
              <input className="form-control" placeholder="RUC / Cédula *" value={nuevoCli.identificacion} onChange={(e) => setNuevoCli({ ...nuevoCli, identificacion: e.target.value })} required />
              <input className="form-control" placeholder="Nombre Contacto *" value={nuevoCli.nombre} onChange={(e) => setNuevoCli({ ...nuevoCli, nombre: e.target.value })} required />
              <input type="email" className="form-control" placeholder="Correo *" value={nuevoCli.correo} onChange={(e) => setNuevoCli({ ...nuevoCli, correo: e.target.value })} required />
              <button type="submit" className="btn btn-primary">Registrar Cliente</button>
            </form>
          )}
          <table>
            <thead>
              <tr>
                <th>Razón Social</th>
                <th>RUC / Identificación</th>
                <th>Usuario Contacto</th>
                <th>Sedes</th>
              </tr>
            </thead>
            <tbody>
              {clientes.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.razonSocial}</strong></td>
                  <td>{c.identificacion}</td>
                  <td>{c.usuario?.nombre} ({c.usuario?.correo})</td>
                  <td>{(c.sedes || []).map((s) => s.nombre).join(', ') || 'Sin sedes'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'tecnicos' && (
        <div className="card">
          {esAdmin && (
            <form onSubmit={crearTecnico} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.5rem', marginBottom: '1rem' }}>
              <input className="form-control" placeholder="Nombre del técnico *" value={nuevoTec.nombre} onChange={(e) => setNuevoTec({ ...nuevoTec, nombre: e.target.value })} required />
              <input type="email" className="form-control" placeholder="Correo *" value={nuevoTec.correo} onChange={(e) => setNuevoTec({ ...nuevoTec, correo: e.target.value })} required />
              <select className="form-control" value={nuevoTec.especialidadId} onChange={(e) => setNuevoTec({ ...nuevoTec, especialidadId: e.target.value })}>
                {especialidades.map((esp) => (
                  <option key={esp.id} value={esp.id}>{esp.nombre}</option>
                ))}
              </select>
              <button type="submit" className="btn btn-primary">Registrar Técnico</button>
            </form>
          )}
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Especialidades</th>
                <th>Carga Activa / Máx.</th>
                <th>Disponibilidad</th>
              </tr>
            </thead>
            <tbody>
              {tecnicos.map((t) => (
                <tr key={t.id}>
                  <td><strong>{t.usuario?.nombre}</strong></td>
                  <td>{t.usuario?.correo}</td>
                  <td>{(t.especialidades || []).map((e) => e.nombre).join(', ')}</td>
                  <td>{t.cargaActual} / {t.cargaMaxima}</td>
                  <td>
                    <span className={`badge ${t.disponible ? 'badge-ok' : 'badge-warn'}`}>
                      {t.disponible ? 'Disponible' : 'No disponible'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'usuarios' && esAdmin && (
        <div className="card">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Rol</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.id}>
                  <td>{u.id}</td>
                  <td><strong>{u.nombre}</strong></td>
                  <td>{u.correo}</td>
                  <td><span className="badge badge-rol">{u.rol?.nombre}</span></td>
                  <td><span className={`badge ${u.activo ? 'badge-ok' : 'badge-danger'}`}>{u.activo ? 'Activo' : 'Inactivo'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
// Vista de catalogos sincronizada con endpoints de I4
