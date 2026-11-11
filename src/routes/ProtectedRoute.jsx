// Componente de Ruta Protegida por Autenticación y Rol (I3 - Rubén García)
import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, rolesPermitidos }) {
  const { autenticado, usuario, cargando } = useAuth();

  if (cargando) {
    return (
      <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
        Verificando sesión...
      </div>
    );
  }

  if (!autenticado || !usuario) {
    return <Navigate to="/login" replace />;
  }

  if (Array.isArray(rolesPermitidos) && rolesPermitidos.length > 0) {
    const rolActual = String(usuario.rol || '').toLowerCase();
    if (!rolesPermitidos.includes(rolActual)) {
      return (
        <div className="card" style={{ maxWidth: 520, margin: '2rem auto', textAlign: 'center' }}>
          <h2 style={{ color: '#dc2626', marginBottom: '0.5rem' }}>Acceso Restringido (403)</h2>
          <p style={{ color: '#475569', marginBottom: '1rem' }}>
            Tu rol actual (<strong>{usuario.rol}</strong>) no tiene permisos para acceder a esta sección.
          </p>
          <p style={{ fontSize: '0.85rem', color: '#64748b' }}>
            Roles autorizados: {rolesPermitidos.join(', ')}
          </p>
        </div>
      );
    }
  }

  return children;
}
