// Enrutador principal de ServiGest Ecuador — 14 Pantallas Protegidas por Rol
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import ProtectedRoute from './routes/ProtectedRoute';
import Layout from './components/Layout';

import LoginPage from './pages/LoginPage';
import RegistroPage from './pages/RegistroPage';
import ReservasPage from './pages/ReservasPage';
import RecuperarPasswordPage from './pages/RecuperarPasswordPage';
import RestablecerPasswordPage from './pages/RestablecerPasswordPage';
import DashboardPage from './pages/DashboardPage';
import SolicitudesPage from './pages/SolicitudesPage';
import NuevaSolicitudPage from './pages/NuevaSolicitudPage';
import SolicitudDetallePage from './pages/SolicitudDetallePage';
import AsignacionPage from './pages/AsignacionPage';
import ReaperturaPage from './pages/ReaperturaPage';
import TecnicosPage from './pages/TecnicosPage';
import ClientesSedesPage from './pages/ClientesSedesPage';
import CatalogosPage from './pages/CatalogosPage';
import UsuariosPage from './pages/UsuariosPage';
import PerfilPage from './pages/PerfilPage';

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <BrowserRouter>
          <Routes>
            {/* Pantallas Públicas (01, 02, 03) */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/registro" element={<RegistroPage />} />
            <Route path="/recuperar" element={<RecuperarPasswordPage />} />
            <Route path="/restablecer" element={<RestablecerPasswordPage />} />

            {/* Pantalla 04: Dashboards por rol */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Layout>
                    <DashboardPage />
                  </Layout>
                </ProtectedRoute>
              }
            />

            {/* Pantalla 05: Listado y búsqueda de solicitudes */}
            <Route
              path="/solicitudes"
              element={
                <ProtectedRoute>
                  <Layout>
                    <SolicitudesPage />
                  </Layout>
                </ProtectedRoute>
              }
            />

            {/* Pantalla 06: Nueva solicitud (Admin, Coordinador y Cliente; nunca Técnico) */}
            <Route
              path="/solicitudes/nueva"
              element={
                <ProtectedRoute rolesPermitidos={['administrador', 'coordinador', 'cliente']}>
                  <Layout>
                    <NuevaSolicitudPage />
                  </Layout>
                </ProtectedRoute>
              }
            />

            {/* Pantalla 07: Detalle de solicitud, adjuntos y auditoría */}
            <Route
              path="/solicitudes/:id"
              element={
                <ProtectedRoute>
                  <Layout>
                    <SolicitudDetallePage />
                  </Layout>
                </ProtectedRoute>
              }
            />

            {/* Pantalla 08: Asignación / reasignación justificada de técnico */}
            <Route
              path="/asignaciones"
              element={
                <ProtectedRoute rolesPermitidos={['administrador', 'coordinador']}>
                  <Layout>
                    <AsignacionPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/solicitudes/:id/asignar"
              element={
                <ProtectedRoute rolesPermitidos={['administrador', 'coordinador']}>
                  <Layout>
                    <AsignacionPage />
                  </Layout>
                </ProtectedRoute>
              }
            />

            {/* Pantalla 09: Reapertura autorizada de solicitud cerrada */}
            <Route
              path="/reaperturas"
              element={
                <ProtectedRoute rolesPermitidos={['administrador', 'coordinador']}>
                  <Layout>
                    <ReaperturaPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/solicitudes/:id/reabrir"
              element={
                <ProtectedRoute rolesPermitidos={['administrador', 'coordinador']}>
                  <Layout>
                    <ReaperturaPage />
                  </Layout>
                </ProtectedRoute>
              }
            />

            {/* Pantalla 10: Gestión de técnicos */}
            <Route
              path="/tecnicos"
              element={
                <ProtectedRoute rolesPermitidos={['administrador', 'coordinador']}>
                  <Layout>
                    <TecnicosPage />
                  </Layout>
                </ProtectedRoute>
              }
            />

            {/* Pantalla 11: Clientes y sedes */}
            <Route
              path="/clientes"
              element={
                <ProtectedRoute rolesPermitidos={['administrador', 'coordinador']}>
                  <Layout>
                    <ClientesSedesPage />
                  </Layout>
                </ProtectedRoute>
              }
            />

            {/* Pantalla 12: Catálogos técnicos y parámetros SLA */}
            <Route
              path="/catalogos"
              element={
                <ProtectedRoute rolesPermitidos={['administrador', 'coordinador']}>
                  <Layout>
                    <CatalogosPage />
                  </Layout>
                </ProtectedRoute>
              }
            />

            {/* Pantalla 13: Usuarios y roles (exclusivo Administrador) */}
            <Route
              path="/usuarios"
              element={
                <ProtectedRoute rolesPermitidos={['administrador']}>
                  <Layout>
                    <UsuariosPage />
                  </Layout>
                </ProtectedRoute>
              }
            />

            {/* Módulo de Reservas e Historial de Reservas */}
            <Route
              path="/reservas"
              element={
                <ProtectedRoute>
                  <Layout>
                    <ReservasPage />
                  </Layout>
                </ProtectedRoute>
              }
            />

            {/* Pantalla 14: Perfil y notificaciones SSE */}
            <Route
              path="/perfil"
              element={
                <ProtectedRoute>
                  <Layout>
                    <PerfilPage />
                  </Layout>
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </NotificationProvider>
    </AuthProvider>
  );
}
