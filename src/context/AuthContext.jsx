// Contexto global de Autenticación y Sesión por Rol (I3 - Rubén García & I1 - José Villamar)
import React, { createContext, useContext, useState, useEffect } from 'react';
import apiClient from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    try {
      const guardado = localStorage.getItem('servigest_usuario');
      return guardado ? JSON.parse(guardado) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('servigest_token') || null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function verificarSesion() {
      const tokenActual = localStorage.getItem('servigest_token');
      if (!tokenActual) {
        setCargando(false);
        return;
      }
      try {
        const res = await apiClient.get('/auth/perfil');
        const perfil = res.data?.data;
        if (perfil) {
          setUsuario(perfil);
          localStorage.setItem('servigest_usuario', JSON.stringify(perfil));
        }
      } catch {
        localStorage.removeItem('servigest_token');
        localStorage.removeItem('servigest_usuario');
        setToken(null);
        setUsuario(null);
      } finally {
        setCargando(false);
      }
    }
    verificarSesion();
  }, []);

  async function login(correo, password) {
    const res = await apiClient.post('/auth/login', { correo, password });
    const { token: nuevoToken, usuario: datosUsuario } = res.data.data;
    localStorage.setItem('servigest_token', nuevoToken);
    localStorage.setItem('servigest_usuario', JSON.stringify(datosUsuario));
    setToken(nuevoToken);
    setUsuario(datosUsuario);
    return datosUsuario;
  }

  async function registrar(datos) {
    const res = await apiClient.post('/auth/registro', datos);
    const { token: nuevoToken, usuario: datosUsuario } = res.data.data;
    localStorage.setItem('servigest_token', nuevoToken);
    localStorage.setItem('servigest_usuario', JSON.stringify(datosUsuario));
    setToken(nuevoToken);
    setUsuario(datosUsuario);
    return datosUsuario;
  }

  async function logout() {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Ignorar si el token ya expiró
    }
    localStorage.removeItem('servigest_token');
    localStorage.removeItem('servigest_usuario');
    setToken(null);
    setUsuario(null);
  }

  async function recargarPerfil() {
    const res = await apiClient.get('/auth/perfil');
    const perfil = res.data?.data;
    if (perfil) {
      setUsuario(perfil);
      localStorage.setItem('servigest_usuario', JSON.stringify(perfil));
    }
    return perfil;
  }

  return (
    <AuthContext.Provider
      value={{
        usuario,
        token,
        autenticado: Boolean(usuario && token),
        cargando,
        login,
        registrar,
        logout,
        recargarPerfil,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
