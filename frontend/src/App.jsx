import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { HOLDING_ROLES, getDefaultRouteForUser, getUserRoleSlug } from './utils/constants';
import MainLayout from './layouts/MainLayout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import AlmacenIngresoPage from './pages/AlmacenIngresoPage';
import EncomiendasPage from './pages/EncomiendasPage';
import ConveniosPage from './pages/ConveniosPage';
import ClientesPage from './pages/ClientesPage';
import MotorizadosPage from './pages/MotorizadosPage';
import CajaPage from './pages/CajaPage';
import UsuariosPage from './pages/UsuariosPage';
import LandingPage from './pages/LandingPage';
import MiEnvioPage from './pages/MiEnvioPage';
import SolicitarConvenioPage from './pages/SolicitarConvenioPage';

function ProtectedRoute({ children, permiso, allowedRoles }) {
  const { isAuthenticated, loading, hasPermission, user } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const roleSlug = getUserRoleSlug(user);
  if (allowedRoles && !allowedRoles.includes(roleSlug)) {
    return <Navigate to={getDefaultRouteForUser(user)} replace />;
  }

  if (permiso && !hasPermission(permiso)) {
    return <Navigate to={getDefaultRouteForUser(user)} replace />;
  }

  return children;
}

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, loading, user } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0F172A]">
        <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={getDefaultRouteForUser(user)} replace />;
  }

  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Flujo Público y Portales Externos (Personas, Clientes y Convenios) */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/mi-envio" element={<MiEnvioPage />} />
          <Route path="/mis-envios" element={<MiEnvioPage initialView="historial" />} />
          <Route path="/solicitar-convenio" element={<SolicitarConvenioPage />} />

          {/* Login / Registro Cliente */}
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <LoginPage />
              </PublicOnlyRoute>
            }
          />

          {/* Flujo 3: Intranet Operativa Holding (Admin, SuperAdmin, Agencia, Caja, Motorizados) */}
          <Route
            element={
              <ProtectedRoute allowedRoles={HOLDING_ROLES}>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/almacen" element={<AlmacenIngresoPage />} />
            <Route path="/encomiendas" element={<EncomiendasPage />} />
            <Route path="/convenios" element={<ConveniosPage />} />
            <Route path="/clientes" element={<ClientesPage />} />
            <Route path="/motorizados" element={<MotorizadosPage />} />
            <Route path="/caja" element={<CajaPage />} />
            <Route
              path="/usuarios"
              element={
                <ProtectedRoute allowedRoles={HOLDING_ROLES} permiso="puede_gestionar_usuarios">
                  <UsuariosPage />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* Cualquier ruta desconocida regresa al inicio público */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
