// Pantalla pública de Registro de Clientes — ServiGest Ecuador
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';
import loginBanner from '../assets/login-banner.jpg';

export default function RegistroPage() {
  const { registrar } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    nombre: '',
    correo: '',
    password: '',
    confirmarPassword: '',
    razonSocial: '',
    identificacion: '',
    telefono: '',
    sedeNombre: 'Matriz',
    sedeCiudad: 'Guayaquil',
    sedeDireccion: '',
  });
  const [mostrarPass, setMostrarPass] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  function actualizar(campo, valor) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
  }

  async function manejarSubmit(e) {
    e.preventDefault();
    setError('');

    if (!form.nombre.trim() || !form.correo.trim() || !form.password) {
      setError('Completa tu nombre, correo electrónico y contraseña.');
      return;
    }
    if (form.password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (form.password !== form.confirmarPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    if (!form.razonSocial.trim() || !form.identificacion.trim() || !form.sedeDireccion.trim()) {
      setError('Completa los datos de tu empresa (razón social, RUC/cédula y dirección de sede).');
      return;
    }

    setEnviando(true);
    try {
      await registrar({
        nombre: form.nombre.trim(),
        correo: form.correo.trim(),
        password: form.password,
        razonSocial: form.razonSocial.trim(),
        identificacion: form.identificacion.trim(),
        telefono: form.telefono.trim() || undefined,
        sedeNombre: form.sedeNombre.trim() || 'Matriz',
        sedeCiudad: form.sedeCiudad.trim() || 'Guayaquil',
        sedeDireccion: form.sedeDireccion.trim(),
      });
      navigate('/', { replace: true });
    } catch (err) {
      const msg =
        err.response?.data?.error?.mensaje ||
        err.response?.data?.error?.message ||
        err.message ||
        'No se pudo completar el registro.';
      setError(msg);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="login-split-root">
      <section
        className="login-banner-panel"
        style={{ backgroundImage: `url(${loginBanner})` }}
        aria-label="Registro ServiGest Ecuador"
      >
        <div className="login-banner-inner">
          <div className="login-banner-logo">
            <BrandLogo variant="dark" height={54} />
          </div>

          <div className="login-banner-hero">
            <h1 className="login-banner-title">
              Registra tu empresa
              <span className="accent">y gestiona tus servicios.</span>
            </h1>

            <div className="login-banner-divider" />

            <p className="login-banner-desc">
              Crea tu cuenta institucional de cliente para registrar solicitudes, agendar reservas técnicas y seguir acuerdos SLA en tiempo real.
            </p>

            <ul className="login-banner-features">
              <li>
                <span className="login-feature-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                </span>
                <span>Acceso privado con aislamiento total de registros</span>
              </li>
              <li>
                <span className="login-feature-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                    <rect x="3" y="4" width="18" height="18" rx="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                </span>
                <span>Agendamiento e historial completo de reservas</span>
              </li>
              <li>
                <span className="login-feature-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                </span>
                <span>Chat de ayuda en vivo con el equipo de soporte</span>
              </li>
            </ul>
          </div>

          <div className="login-banner-footer">
            <span>CLIMATIZACIÓN</span>
            <span className="login-spec-dot" />
            <span>ELECTRICIDAD</span>
            <span className="login-spec-dot" />
            <span>REDES</span>
            <span className="login-spec-dot" />
            <span>SEGURIDAD</span>
          </div>
        </div>
      </section>

      <main className="login-form-panel">
        <div className="auth-card auth-card-wide">
          <div className="auth-card-logo">
            <BrandLogo variant="light" height={40} />
          </div>

          <h2 className="auth-card-title">Crear cuenta de cliente</h2>
          <p className="auth-card-subtitle">Completa los datos de tu cuenta, empresa y sede principal.</p>

          {error && (
            <div className="alert alert-error" role="alert">
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={manejarSubmit} noValidate>
            <div className="registro-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="reg-nombre">Nombre completo</label>
                <input
                  id="reg-nombre"
                  type="text"
                  className="form-control"
                  value={form.nombre}
                  onChange={(e) => actualizar('nombre', e.target.value)}
                  placeholder="Ej. María Torres"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-correo">Correo institucional</label>
                <input
                  id="reg-correo"
                  type="email"
                  className="form-control"
                  value={form.correo}
                  onChange={(e) => actualizar('correo', e.target.value)}
                  placeholder="usuario@empresa.com"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-pass">Contraseña (mín. 6)</label>
                <div className="input-icon-wrap">
                  <input
                    id="reg-pass"
                    type={mostrarPass ? 'text' : 'password'}
                    className="form-control has-right"
                    value={form.password}
                    onChange={(e) => actualizar('password', e.target.value)}
                    placeholder="••••••"
                    required
                  />
                  <button
                    type="button"
                    className="input-icon-right"
                    onClick={() => setMostrarPass((v) => !v)}
                    aria-label="Mostrar u ocultar contraseña"
                  >
                    {mostrarPass ? 'Ocultar' : 'Ver'}
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-pass2">Confirmar contraseña</label>
                <input
                  id="reg-pass2"
                  type={mostrarPass ? 'text' : 'password'}
                  className="form-control"
                  value={form.confirmarPassword}
                  onChange={(e) => actualizar('confirmarPassword', e.target.value)}
                  placeholder="Repite la contraseña"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-empresa">Empresa / Razón social</label>
                <input
                  id="reg-empresa"
                  type="text"
                  className="form-control"
                  value={form.razonSocial}
                  onChange={(e) => actualizar('razonSocial', e.target.value)}
                  placeholder="Ej. Corporación Pacífico S.A."
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-ruc">RUC o Cédula</label>
                <input
                  id="reg-ruc"
                  type="text"
                  className="form-control"
                  value={form.identificacion}
                  onChange={(e) => actualizar('identificacion', e.target.value)}
                  placeholder="Ej. 0993456789001"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-tel">Teléfono (opcional)</label>
                <input
                  id="reg-tel"
                  type="text"
                  className="form-control"
                  value={form.telefono}
                  onChange={(e) => actualizar('telefono', e.target.value)}
                  placeholder="Ej. 04-2551234"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-sede">Nombre de sede principal</label>
                <input
                  id="reg-sede"
                  type="text"
                  className="form-control"
                  value={form.sedeNombre}
                  onChange={(e) => actualizar('sedeNombre', e.target.value)}
                  placeholder="Matriz"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-ciudad">Ciudad</label>
                <input
                  id="reg-ciudad"
                  type="text"
                  className="form-control"
                  value={form.sedeCiudad}
                  onChange={(e) => actualizar('sedeCiudad', e.target.value)}
                  placeholder="Guayaquil"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-dir">Dirección de sede</label>
                <input
                  id="reg-dir"
                  type="text"
                  className="form-control"
                  value={form.sedeDireccion}
                  onChange={(e) => actualizar('sedeDireccion', e.target.value)}
                  placeholder="Av. Francisco de Orellana Km 2"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '0.78rem 1rem', fontSize: '0.93rem', marginTop: '0.4rem' }}
              disabled={enviando}
            >
              {enviando ? 'Creando cuenta...' : 'Registrarme e ingresar'}
            </button>
          </form>

          <div className="auth-link-center">
            <Link to="/login" className="auth-link-btn">
              ¿Ya tienes cuenta? Inicia sesión aquí
            </Link>
          </div>
        </div>

        <p className="auth-copyright">&copy; ServiGest Ecuador</p>
      </main>
    </div>
  );
}
