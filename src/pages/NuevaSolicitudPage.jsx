// Pantalla 06/14 — Nueva Solicitud de Servicio (Asistente 3 Pasos + Evidencia Inicial)
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import apiClient, { extraerMensajeError } from '../api/client';

export default function NuevaSolicitudPage() {
  const { usuario } = useAuth();
  const navigate = useNavigate();
  const rol = String(usuario?.rol || '').toLowerCase();
  const esCliente = rol === 'cliente';

  const [clientes, setClientes] = useState([]);
  const [sedes, setSedes] = useState([]);
  const [especialidades, setEspecialidades] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [prioridades, setPrioridades] = useState([]);

  const [paso, setPaso] = useState(1);
  const [areaSeleccionadaId, setAreaSeleccionadaId] = useState('');
  const [clienteId, setClienteId] = useState(usuario?.clienteId ? String(usuario.clienteId) : '');
  const [sedeId, setSedeId] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [prioridad, setPrioridad] = useState('alta');
  const [equipoAfectado, setEquipoAfectado] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [archivo, setArchivo] = useState(null);

  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function cargarCatalogos() {
      setCargando(true);
      try {
        const [rEsp, rCat, rPrio, rCli] = await Promise.all([
          apiClient.get('/especialidades?activa=true'),
          apiClient.get('/categorias-servicio?activa=true'),
          apiClient.get('/prioridades'),
          apiClient.get('/clientes?activo=true'),
        ]);
        const esps = rEsp.data?.data || [];
        const cats = rCat.data?.data || [];
        const prios = rPrio.data?.data || [];
        const clis = rCli.data?.data || [];

        setEspecialidades(esps);
        setCategorias(cats);
        setPrioridades(prios);
        setClientes(clis);

        if (esps.length > 0) {
          setAreaSeleccionadaId(String(esps[0].id));
          const catIni = cats.find((c) => Number(c.especialidadId) === Number(esps[0].id)) || cats[0];
          if (catIni) setCategoriaId(String(catIni.id));
        } else if (cats.length > 0) {
          setCategoriaId(String(cats[0].id));
        }

        const cliInicial = esCliente
          ? clis.find((c) => Number(c.id) === Number(usuario?.clienteId)) || clis[0]
          : clis[0];

        if (cliInicial) {
          setClienteId(String(cliInicial.id));
          const sedesIni = cliInicial.sedes || [];
          setSedes(sedesIni);
          if (sedesIni[0]) setSedeId(String(sedesIni[0].id));
        }
      } catch (err) {
        setError(extraerMensajeError(err));
      } finally {
        setCargando(false);
      }
    }
    cargarCatalogos();
  }, [esCliente, usuario?.clienteId]);

  async function cambiarCliente(nuevoCliId) {
    setClienteId(nuevoCliId);
    const encontrado = clientes.find((c) => String(c.id) === String(nuevoCliId));
    if (encontrado && Array.isArray(encontrado.sedes)) {
      setSedes(encontrado.sedes);
      setSedeId(encontrado.sedes[0] ? String(encontrado.sedes[0].id) : '');
    } else {
      try {
        const r = await apiClient.get(`/clientes/${nuevoCliId}/sedes`);
        const lista = r.data?.data || [];
        setSedes(lista);
        setSedeId(lista[0] ? String(lista[0].id) : '');
      } catch {
        setSedes([]);
        setSedeId('');
      }
    }
  }

  function seleccionarArea(espId) {
    setAreaSeleccionadaId(String(espId));
    const catsArea = categorias.filter((c) => String(c.especialidadId) === String(espId));
    if (catsArea[0]) {
      setCategoriaId(String(catsArea[0].id));
    }
  }

  const categoriasFiltradas = areaSeleccionadaId
    ? categorias.filter((c) => String(c.especialidadId) === String(areaSeleccionadaId))
    : categorias;

  const clienteActual = clientes.find((c) => String(c.id) === String(clienteId));

  async function manejarSubmit(e) {
    e.preventDefault();
    setError('');

    if (!sedeId) {
      setError('Debes seleccionar una sede válida.');
      return;
    }
    if (!categoriaId) {
      setError('Debes seleccionar una categoría de servicio.');
      return;
    }
    if (!descripcion.trim() || descripcion.trim().length < 5) {
      setError('Describe el problema técnico con el detalle suficiente (mínimo 5 caracteres).');
      return;
    }

    setEnviando(true);
    try {
      const res = await apiClient.post('/solicitudes', {
        clienteId: Number(clienteId),
        sedeId: Number(sedeId),
        categoriaId: Number(categoriaId),
        prioridad,
        equipoAfectado: equipoAfectado.trim() || undefined,
        descripcion: descripcion.trim(),
      });
      const creada = res.data?.data;

      if (creada?.id && archivo) {
        const fd = new FormData();
        fd.append('archivo', archivo);
        await apiClient.post(`/solicitudes/${creada.id}/adjuntos`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      navigate(creada?.id ? `/solicitudes/${creada.id}` : '/solicitudes');
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-kicker">Registro de requerimiento</div>
          <h1 className="page-title">Nueva solicitud</h1>
          <p className="page-subtitle">
            Disponible para Administrador, Coordinador y Cliente. El plazo SLA se calcula automáticamente al guardar.
          </p>
        </div>
        <Link to="/solicitudes" className="btn btn-outline">
          Volver al listado
        </Link>
      </div>

      {/* Stepper de 3 pasos (Página 6) */}
      <div className="stepper-bar" style={{ maxWidth: 680 }}>
        {[
          { n: 1, label: 'Servicio' },
          { n: 2, label: 'Sede y equipo' },
          { n: 3, label: 'Descripción y evidencia' },
        ].map((item) => (
          <div
            key={item.n}
            className={`stepper-item ${paso > item.n ? 'done' : paso === item.n ? 'current' : ''}`}
            style={{ cursor: 'pointer' }}
            onClick={() => setPaso(item.n)}
          >
            <span className="stepper-dot">{item.n}</span>
            <span className="stepper-label">{item.label}</span>
          </div>
        ))}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {cargando ? (
        <div className="card">
          <div className="skeleton-line" style={{ width: '40%', marginBottom: '1rem' }} />
          <div className="skeleton-line" style={{ width: '100%', height: 90 }} />
        </div>
      ) : (
        <form onSubmit={manejarSubmit}>
          <div className="grid-asymmetric" style={{ alignItems: 'start' }}>
            {/* Columna principal del formulario */}
            <div className="card" style={{ marginBottom: 0 }}>
              {/* Empresa asociada (Bloqueada si es Cliente, Página 6) */}
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                  <label className="form-label" style={{ marginBottom: 0 }}>
                    Empresa asociada
                  </label>
                  {esCliente && <span className="badge badge-info">No editable por Cliente</span>}
                </div>
                {esCliente ? (
                  <input
                    type="text"
                    className="form-control"
                    value={
                      clienteActual
                        ? `${clienteActual.razonSocial} · tomada de la cuenta`
                        : 'Empresa asociada a tu cuenta'
                    }
                    disabled
                  />
                ) : (
                  <select
                    className="form-control"
                    value={clienteId}
                    onChange={(e) => cambiarCliente(e.target.value)}
                    required
                  >
                    {clientes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.razonSocial} ({c.identificacion})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Selección visual de Área Técnica */}
              <div className="form-group">
                <label className="form-label">Área técnica / Especialidad</label>
                <div className="area-cards-grid">
                  {especialidades.map((esp) => {
                    const active = String(areaSeleccionadaId) === String(esp.id);
                    return (
                      <button
                        key={esp.id}
                        type="button"
                        className={`area-card ${active ? 'selected' : ''}`}
                        onClick={() => {
                          seleccionarArea(esp.id);
                          setPaso(2);
                        }}
                      >
                        <strong style={{ fontSize: '0.84rem', color: 'var(--petrol-900)' }}>{esp.nombre}</strong>
                        <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                          {esp._count?.categorias ?? 0} categoría(s)
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Sede</label>
                  <select
                    className="form-control"
                    value={sedeId}
                    onChange={(e) => {
                      setSedeId(e.target.value);
                      if (paso < 2) setPaso(2);
                    }}
                    required
                  >
                    {sedes.length === 0 ? (
                      <option value="">Sin sedes disponibles</option>
                    ) : (
                      sedes.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nombre} · {s.ciudad || 'Guayaquil'}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Categoría de servicio</label>
                  <select
                    className="form-control"
                    value={categoriaId}
                    onChange={(e) => setCategoriaId(e.target.value)}
                    required
                  >
                    {(categoriasFiltradas.length > 0 ? categoriasFiltradas : categorias).map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Prioridad SLA</label>
                  <select
                    className="form-control"
                    value={prioridad}
                    onChange={(e) => setPrioridad(e.target.value)}
                    required
                  >
                    {prioridades.map((p) => (
                      <option key={p.id} value={p.nombre}>
                        {p.nombre.toUpperCase()} — Plazo objetivo: {p.plazoHoras} horas
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Equipo afectado</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Ej. Chiller Carrier 01 / UPS 10kVA"
                    value={equipoAfectado}
                    onChange={(e) => {
                      setEquipoAfectado(e.target.value);
                      if (paso < 2) setPaso(2);
                    }}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Descripción del problema</label>
                <textarea
                  className="form-control"
                  rows="4"
                  placeholder="Describe síntomas, ubicación exacta, impacto operativo y condiciones de acceso."
                  value={descripcion}
                  onChange={(e) => {
                    setDescripcion(e.target.value);
                    if (e.target.value.trim().length > 4) setPaso(3);
                  }}
                  required
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                <button type="submit" className="btn btn-primary" disabled={enviando}>
                  {enviando ? 'Registrando solicitud...' : 'Registrar solicitud'}
                </button>
                {esCliente && (
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    La empresa del Cliente proviene de su cuenta y permanece bloqueada.
                  </span>
                )}
              </div>
            </div>

            {/* Tarjeta lateral de Evidencias (Página 6) */}
            <div className="card" style={{ marginBottom: 0 }}>
              <h3 className="card-title">Evidencias</h3>
              <p className="card-subtitle">Adjunta opcionalmente una fotografía o documento técnico inicial.</p>

              <label className="upload-dropzone" style={{ display: 'block' }}>
                <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--petrol-900)', marginBottom: '0.3rem' }}>
                  Selecciona un archivo desde tu equipo
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '0.85rem' }}>
                  PDF, PNG, JPG, WEBP, TXT, DOC o DOCX (máx. 5 MB)
                </div>
                <span className="btn btn-outline btn-sm">Seleccionar archivo</span>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.doc,.docx"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    setArchivo(f);
                    if (f) setPaso(3);
                  }}
                />
              </label>

              {archivo && (
                <div style={{ marginTop: '1.15rem' }}>
                  <div className="form-label">Vista previa</div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.75rem',
                      padding: '0.75rem',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-canvas)',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.84rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {archivo.name}
                      </div>
                      <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {(archivo.size / 1024).toFixed(1)} KB
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => setArchivo(null)}
                    >
                      Retirar
                    </button>
                  </div>
                </div>
              )}

              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '1rem' }}>
                Formatos y tamaño máximo validados directamente por el servidor (`/api/solicitudes/:id/adjuntos`).
              </p>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
