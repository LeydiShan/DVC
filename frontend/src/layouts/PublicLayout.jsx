import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDefaultRouteForUser } from '../utils/constants';

export default function PublicLayout({ children }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuth();
  const [menuAbierto, setMenuAbierto] = useState(false);

  const irASeccion = (e, id) => {
    e.preventDefault();
    setMenuAbierto(false);
    if (pathname === '/') {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    navigate('/');
    setTimeout(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 120);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const portalRoute = getDefaultRouteForUser(user);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      {/* Franja superior: Personas | Emprendedores | Corporativo */}
      <div className="bg-[#0F172A] text-slate-300 text-xs border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between">
          <div className="flex items-center h-full">
            <Link
              to="/"
              className={`h-full px-4 flex items-center font-medium transition-colors ${
                pathname === '/'
                  ? 'bg-[#F59E0B] text-[#090D16] font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Personas
            </Link>
            <Link
              to="/solicitar-convenio"
              className={`h-full px-4 flex items-center font-medium transition-colors ${
                pathname === '/solicitar-convenio'
                  ? 'bg-[#F59E0B] text-[#090D16] font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Emprendedores
            </Link>
            <a
              href="#corporativo"
              onClick={(e) => irASeccion(e, 'corporativo')}
              className="h-full px-4 flex items-center font-medium text-slate-300 hover:text-white transition-colors"
            >
              Corporativo
            </a>
          </div>

          <div className="hidden sm:flex items-center gap-5 text-slate-400">
            <a
              href="#servicios"
              onClick={(e) => irASeccion(e, 'servicios')}
              className="hover:text-white transition-colors"
            >
              Servicios
            </a>
            <a
              href="#contacto-footer"
              onClick={(e) => irASeccion(e, 'contacto-footer')}
              className="hover:text-white transition-colors"
            >
              Contáctanos
            </a>
          </div>
        </div>
      </div>

      {/* Barra principal amarilla corporativa */}
      <header className="sticky top-0 z-30 bg-[#F59E0B] text-[#090D16] shadow-xs border-b border-amber-600/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Logo o marca tipográfica */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <img
              src="/images/logo-dely-veloz.png"
              alt="Dely Veloz Express"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
              className="h-9 w-auto object-contain"
            />
            <span className="font-display font-extrabold tracking-tight text-xl sm:text-2xl text-[#090D16] uppercase">
              DELY VELOZ
            </span>
          </Link>

          {/* Navegación principal */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#090D16]">
            <a
              href="#servicios"
              onClick={(e) => irASeccion(e, 'servicios')}
              className="hover:opacity-75 underline-offset-4 hover:underline"
            >
              Servicios
            </a>
            <a
              href="#novedades"
              onClick={(e) => irASeccion(e, 'novedades')}
              className="hover:opacity-75 underline-offset-4 hover:underline"
            >
              Novedades
            </a>
            <a
              href="#contacto-footer"
              onClick={(e) => irASeccion(e, 'contacto-footer')}
              className="hover:opacity-75 underline-offset-4 hover:underline"
            >
              Contáctanos
            </a>
          </nav>

          {/* Acciones derecha */}
          <div className="flex items-center gap-2.5">
            <Link
              to="/mi-envio"
              className="px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-bold bg-[#0F172A] text-white hover:bg-slate-800 transition-colors"
            >
              Registra envío
            </Link>

            {isAuthenticated ? (
              <>
                <Link
                  to={portalRoute}
                  className="hidden sm:inline-block px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-bold bg-white text-[#0F172A] border border-slate-900/20 hover:bg-slate-50 transition-colors"
                >
                  Mi cuenta
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3 py-1.5 rounded-md text-xs sm:text-sm font-bold bg-white/90 text-[#090D16] border border-slate-900/20 hover:bg-white transition-colors cursor-pointer"
                >
                  Salir
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-bold bg-white text-[#0F172A] border border-slate-900/20 hover:bg-slate-50 transition-colors"
              >
                Inicia sesión
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMenuAbierto((v) => !v)}
              className="md:hidden px-2.5 py-1.5 rounded border border-slate-900/30 text-xs font-bold text-[#090D16]"
            >
              {menuAbierto ? 'Cerrar' : 'Menú'}
            </button>
          </div>
        </div>

        {menuAbierto && (
          <div className="md:hidden bg-amber-400 border-t border-amber-600/20 px-4 py-3 space-y-2 text-sm font-semibold text-[#090D16]">
            <a
              href="#servicios"
              onClick={(e) => irASeccion(e, 'servicios')}
              className="block py-1"
            >
              Servicios
            </a>
            <a
              href="#novedades"
              onClick={(e) => irASeccion(e, 'novedades')}
              className="block py-1"
            >
              Novedades
            </a>
            <a
              href="#contacto-footer"
              onClick={(e) => irASeccion(e, 'contacto-footer')}
              className="block py-1"
            >
              Contáctanos
            </a>
            {isAuthenticated && (
              <Link to={portalRoute} onClick={() => setMenuAbierto(false)} className="block py-1">
                Ir a mi cuenta
              </Link>
            )}
          </div>
        )}
      </header>

      {/* Contenido */}
      <main className="flex-1">{children}</main>

      {/* Footer oscuro corporativo */}
      <footer id="contacto-footer" className="bg-[#0F172A] text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs">
          <div className="space-y-3">
            <p className="font-display text-xl font-extrabold text-[#F59E0B] tracking-tight uppercase">
              DELY VELOZ EXPRESS
            </p>
            <p className="text-slate-400 leading-relaxed">
              Servicio de envíos, recojos y distribución en Juliaca, Azángaro, Lampa y rutas conectadas.
            </p>
            <p className="text-slate-200 font-semibold">Central: 962 528 282</p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-white">Información</h3>
            <ul className="space-y-2 text-slate-400">
              <li>
                <a
                  href="#corporativo"
                  onClick={(e) => irASeccion(e, 'corporativo')}
                  className="hover:text-[#F59E0B] transition-colors"
                >
                  Emprendedores y Corporativo
                </a>
              </li>
              <li>
                <a
                  href="#servicios"
                  onClick={(e) => irASeccion(e, 'servicios')}
                  className="hover:text-[#F59E0B] transition-colors"
                >
                  Nuestros servicios
                </a>
              </li>
              <li>
                <a
                  href="#novedades"
                  onClick={(e) => irASeccion(e, 'novedades')}
                  className="hover:text-[#F59E0B] transition-colors"
                >
                  Novedades y avisos
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-white">Servicios</h3>
            <ul className="space-y-2 text-slate-400">
              <li>
                <Link to="/mi-envio" className="hover:text-[#F59E0B] transition-colors">
                  Registra tu envío
                </Link>
              </li>
              <li>
                <Link to="/solicitar-convenio" className="hover:text-[#F59E0B] transition-colors">
                  Solicitar convenio
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-[#F59E0B] transition-colors">
                  Inicia sesión
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-white">Sede Principal</h3>
            <p className="text-slate-400 leading-relaxed">
              Jr. Jáuregui 420, Juliaca — San Román, Puno.
              <br />
              Atención de lunes a sábado.
            </p>
          </div>
        </div>

        <div className="border-t border-slate-900 py-4 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>Copyright © {new Date().getFullYear()} Dely Veloz Express S.A.C.</span>
          <span>Todos los derechos reservados</span>
        </div>
      </footer>
    </div>
  );
}
