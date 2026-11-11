// Enrutador principal con Rutas Protegidas por Rol (I3 - Rubén García)
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import SolicitudesPage from './pages/SolicitudesPage';
import CatalogosPage from './pages/CatalogosPage';
import PerfilPage from './pages/PerfilPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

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
    </AuthProvider>
  );
}
