import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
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

function ProtectedRoute({ children, permiso }) {
  const { isAuthenticated, loading, hasPermission } = useAuth();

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

  if (permiso && !hasPermission(permiso)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <LoginPage />
              </PublicOnlyRoute>
            }
          />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="almacen" element={<AlmacenIngresoPage />} />
            <Route path="encomiendas" element={<EncomiendasPage />} />
            <Route path="convenios" element={<ConveniosPage />} />
            <Route path="clientes" element={<ClientesPage />} />
            <Route path="motorizados" element={<MotorizadosPage />} />
            <Route path="caja" element={<CajaPage />} />
            <Route
              path="usuarios"
              element={
                <ProtectedRoute permiso="puede_gestionar_usuarios">
                  <UsuariosPage />
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
