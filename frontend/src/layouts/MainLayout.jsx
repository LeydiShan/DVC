import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Store,
  Bike,
  Wallet,
  Users,
  Menu,
  X,
  LogOut,
  MapPin,
  ShieldCheck,
  Warehouse,
  Contact2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { MODULOS_SIDEBAR, ROLES } from '../utils/constants';

const ICONOS_MODULO = {
  dashboard: LayoutDashboard,
  almacen: Warehouse,
  encomiendas: Package,
  convenios: Store,
  clientes: Contact2,
  motorizados: Bike,
  caja: Wallet,
  usuarios: Users,
};

export default function MainLayout() {
  const { user, logout, hasPermission, hasRole } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navigate = useNavigate();

  const modulosVisibles = MODULOS_SIDEBAR.filter((mod) => {
    if (mod.permiso && !hasPermission(mod.permiso)) return false;
    if (mod.roles && !hasRole(...mod.roles)) return false;
    return true;
  });

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sedeLabel = user?.sede
    ? `${user.sede.ciudad}${user.sede.sector ? ` · Sector ${user.sede.sector}` : ''}`
    : user?.convenio
      ? user.convenio.nombre_comercial
      : 'Multi-Sede';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-slate-900 text-slate-100 border-r border-slate-800 z-30">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-800">
          <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 font-black flex items-center justify-center shadow-sm">
            DV
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold tracking-tight text-white truncate">Dely Veloz Express</p>
            <p className="text-[11px] text-amber-400 font-medium truncate">Sistema Logístico DVC</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {modulosVisibles.map((mod) => {
            const Icon = ICONOS_MODULO[mod.id] || Package;
            return (
              <NavLink
                key={mod.id}
                to={mod.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="truncate">{mod.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="bg-slate-800/70 rounded-xl p-3 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-white truncate">
                {user?.nombres} {user?.apellidos}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/20 text-amber-300 shrink-0">
                <ShieldCheck className="w-3 h-3" />
                {user?.rol?.nombre}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 truncate">
              <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">{sedeLabel}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-rose-600/20 border border-slate-700 hover:border-rose-500/40 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Mobile Top Header (Mobile-First) */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-slate-900 text-white px-4 flex items-center justify-between border-b border-slate-800 shadow-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-amber-500 text-slate-950 font-black text-sm flex items-center justify-center shrink-0">
            DV
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold leading-tight truncate">Dely Veloz DVC</p>
            <p className="text-[11px] text-amber-400 leading-tight truncate">
              {user?.rol?.nombre} · {sedeLabel}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Abrir menú"
          className="p-2 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700"
        >
          <Menu className="w-5 h-5" />
        </button>
      </header>

      {/* Mobile Slide-over Drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-slate-900 text-white h-full flex flex-col z-10 shadow-2xl">
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-800">
              <span className="font-bold text-sm text-amber-400">Menú DVC</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {modulosVisibles.map((mod) => {
                const Icon = ICONOS_MODULO[mod.id] || Package;
                return (
                  <NavLink
                    key={mod.id}
                    to={mod.path}
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium ${
                        isActive ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
                      }`
                    }
                  >
                    <Icon className="w-5 h-5" />
                    <span>{mod.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-800">
              <p className="text-xs font-semibold text-white mb-0.5">
                {user?.nombres} {user?.apellidos}
              </p>
              <p className="text-[11px] text-slate-400 mb-3">{user?.email}</p>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-rose-600/20 text-rose-300 border border-rose-500/30 text-xs font-semibold"
              >
                <LogOut className="w-4 h-4" />
                Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 pb-20 lg:pb-8 min-w-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar (ideal para Motorizados en ruta) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 px-2 py-1.5 flex items-center justify-around shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
        {modulosVisibles.slice(0, user?.rol?.slug === ROLES.MOTORIZADO ? 4 : 5).map((mod) => {
          const Icon = ICONOS_MODULO[mod.id] || Package;
          return (
            <NavLink
              key={mod.id}
              to={mod.path}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                  isActive ? 'text-amber-600 font-semibold' : 'text-slate-500'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              <span>{mod.shortLabel}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
