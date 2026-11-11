// Vista Principal por Rol - Resumen e Indicadores (I3 - Rubén García)
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import apiClient, { extraerMensajeError } from '../api/client';

export default function DashboardPage() {
  const { usuario } = useAuth();
  const [solicitudes, setSolicitudes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function cargarResumen() {
      setCargando(true);
      setError('');
      try {
        const res = await apiClient.get('/solicitudes?limit=100');
        setSolicitudes(res.data?.data?.solicitudes || []);
      } catch (err) {
        setError(extraerMensajeError(err));
      } finally {
        setCargando(false);
      }
    }
    cargarResumen();
  }, []);

  const total = solicitudes.length;
  const abiertas = solicitudes.filter((s) => !s.estado?.esFinal).length;
  const porVencer = solicitudes.filter((s) => s.plazo?.proximaAVencer).length;
  const vencidas = solicitudes.filter((s) => s.plazo?.vencida).length;
  const cerradas = solicitudes.filter((s) => s.estado?.nombre === 'cerrada').length;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem' }}>Panel Operativo — {usuario?.rol?.toUpperCase()}</h1>
          <p style={{ color: '#64748b', fontSize: '0.92rem' }}>
            Bienvenido/a, <strong>{usuario?.nombre}</strong>. Aquí tienes el estado actual de las solicitudes según tus permisos.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link to="/solicitudes" className="btn btn-primary">
            Ver y Gestionar Solicitudes
          </Link>
          {['administrador', 'coordinador'].includes(usuario?.rol) && (
            <Link to="/catalogos" className="btn btn-outline">
              Catálogos y Directorio
            </Link>
          )}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid-cards">
        <div className="stat-card">
          <div className="stat-label">Solicitudes Visibles</div>
          <div className="stat-value">{cargando ? '...' : total}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Activas / En Curso</div>
          <div className="stat-value" style={{ color: '#1e40af' }}>{cargando ? '...' : abiertas}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Próximas a Vencer</div>
          <div className="stat-value" style={{ color: '#d97706' }}>{cargando ? '...' : porVencer}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Vencidas (Fuera de plazo)</div>
          <div className="stat-value" style={{ color: '#dc2626' }}>{cargando ? '...' : vencidas}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Cerradas con Resolución</div>
          <div className="stat-value" style={{ color: '#16a34a' }}>{cargando ? '...' : cerradas}</div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '0.75rem' }}>Permisos activos para tu rol ({usuario?.rol})</h3>
        {usuario?.rol === 'administrador' && (
          <p style={{ color: '#475569' }}>
            Como <strong>Administrador</strong> tienes control total sobre usuarios, clientes, sedes, técnicos, especialidades, categorías de servicio y todo el ciclo de vida de las solicitudes.
          </p>
        )}
        {usuario?.rol === 'coordinador' && (
          <p style={{ color: '#475569' }}>
            Como <strong>Coordinador</strong> puedes consultar todos los catálogos, supervisar la carga de los técnicos, aprobar solicitudes registradas y validar/cerrar solicitudes resueltas.
          </p>
        )}
        {usuario?.rol === 'tecnico' && (
          <p style={{ color: '#475569' }}>
            Como <strong>Técnico</strong> visualizas únicamente las solicitudes asignadas a tu cargo y puedes actualizar su avance (<em>en_proceso</em>, <em>pendiente_informacion</em>, <em>resuelta</em> con resolución documentada).
          </p>
        )}
        {usuario?.rol === 'cliente' && (
          <p style={{ color: '#475569' }}>
            Como <strong>Cliente</strong> puedes registrar nuevas solicitudes de servicio técnico para tus sedes y dar seguimiento en tiempo real al historial de tus solicitudes.
          </p>
        )}
      </div>
    </div>
  );
}
