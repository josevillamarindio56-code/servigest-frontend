// Vista de Perfil del Usuario Autenticado (I1 - José Villamar & I3 - Rubén García)
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import apiClient, { extraerMensajeError } from '../api/client';

export default function PerfilPage() {
  const { usuario, recargarPerfil } = useAuth();
  const [nombre, setNombre] = useState(usuario?.nombre || '');
  const [passwordActual, setPasswordActual] = useState('');
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  async function guardarCambios(e) {
    e.preventDefault();
    setMensaje('');
    setError('');
    try {
      const payload = { nombre };
      if (nuevaPassword) {
        payload.passwordActual = passwordActual;
        payload.nuevaPassword = nuevaPassword;
      }
      await apiClient.patch('/auth/perfil', payload);
      await recargarPerfil();
      setPasswordActual('');
      setNuevaPassword('');
      setMensaje('Perfil actualizado correctamente.');
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  }

  return (
    <div style={{ maxWidth: 600 }}>
      <h1 style={{ fontSize: '1.45rem', marginBottom: '1rem' }}>Mi Perfil</h1>

      <div className="card">
        {error && <div className="alert alert-error">{error}</div>}
        {mensaje && <div className="alert alert-success">{mensaje}</div>}

        <form onSubmit={guardarCambios}>
          <div className="form-group">
            <label className="form-label">Correo electrónico (no editable)</label>
            <input type="text" className="form-control" value={usuario?.correo || ''} disabled />
          </div>

          <div className="form-group">
            <label className="form-label">Rol asignado</label>
            <input type="text" className="form-control" value={usuario?.rol || ''} disabled />
          </div>

          <div className="form-group">
            <label className="form-label">Nombre completo</label>
            <input
              type="text"
              className="form-control"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
            />
          </div>

          <hr style={{ margin: '1.25rem 0', border: 'none', borderTop: '1px solid #e2e8f0' }} />
          <h4 style={{ marginBottom: '0.75rem' }}>Cambiar Contraseña (opcional)</h4>

          <div className="form-group">
            <label className="form-label">Contraseña actual</label>
            <input
              type="password"
              className="form-control"
              value={passwordActual}
              onChange={(e) => setPasswordActual(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Nueva contraseña (mín. 6 caracteres)</label>
            <input
              type="password"
              className="form-control"
              value={nuevaPassword}
              onChange={(e) => setNuevaPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary">
            Guardar Cambios
          </button>
        </form>
      </div>
    </div>
  );
}
