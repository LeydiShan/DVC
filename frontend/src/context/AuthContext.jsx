import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../services/api';
import { ROLES } from '../utils/constants';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('dvc_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('dvc_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('dvc_token')));

  const refreshProfile = useCallback(async () => {
    const activeToken = localStorage.getItem('dvc_token');
    if (!activeToken) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      if (data.ok && data.usuario) {
        setUser(data.usuario);
        localStorage.setItem('dvc_user', JSON.stringify(data.usuario));
      }
    } catch {
      localStorage.removeItem('dvc_token');
      localStorage.removeItem('dvc_user');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (identificador, password) => {
    const { data } = await api.post('/auth/login', { identificador, password });
    localStorage.setItem('dvc_token', data.token);
    localStorage.setItem('dvc_user', JSON.stringify(data.usuario));
    setToken(data.token);
    setUser(data.usuario);
    return data.usuario;
  };

  const registerCliente = async (payload) => {
    const { data } = await api.post('/auth/register-cliente', payload);
    localStorage.setItem('dvc_token', data.token);
    localStorage.setItem('dvc_user', JSON.stringify(data.usuario));
    setToken(data.token);
    setUser(data.usuario);
    return data.usuario;
  };

  const logout = () => {
    localStorage.removeItem('dvc_token');
    localStorage.removeItem('dvc_user');
    setToken(null);
    setUser(null);
  };

  const hasPermission = (permKey) => {
    if (!permKey) return true;
    if (!user) return false;
    if (user.rol?.slug === ROLES.SUPERADMIN) return true;
    return Boolean(user.permisos?.[permKey]);
  };

  const hasRole = (...roles) => {
    if (!user?.rol?.slug) return false;
    return roles.includes(user.rol.slug);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        loading,
        login,
        registerCliente,
        logout,
        refreshProfile,
        hasPermission,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
