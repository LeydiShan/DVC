import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, Eye, EyeOff, Truck, AlertCircle, Loader2, UserPlus, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDefaultRouteForUser } from '../utils/constants';

export default function LoginPage() {
  const { login, registerCliente } = useAuth();
  const navigate = useNavigate();

  const [modo, setModo] = useState('login'); // 'login' | 'registro'
  const [identificador, setIdentificador] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Registro rápido cliente
  const [regForm, setRegForm] = useState({
    dni: '',
    nombres: '',
    apellidos: '',
    telefono: '',
    email: '',
    password: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!identificador.trim() || !password) {
      setError('Ingrese su correo electrónico o DNI y su contraseña.');
      return;
    }

    setSubmitting(true);
    try {
      const usuario = await login(identificador.trim(), password);
      navigate(getDefaultRouteForUser(usuario), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo iniciar sesión. Verifique sus credenciales.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!/^\d{8}$/.test(regForm.dni.trim())) {
      setError('Ingrese un DNI válido de 8 dígitos.');
      return;
    }
    if (!regForm.nombres.trim() || !regForm.apellidos.trim() || !regForm.email.trim()) {
      setError('Complete sus nombres, apellidos y correo electrónico.');
      return;
    }
    if (regForm.password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setSubmitting(true);
    try {
      const usuario = await registerCliente({
        dni: regForm.dni.trim(),
        nombres: regForm.nombres.trim(),
        apellidos: regForm.apellidos.trim(),
        telefono: regForm.telefono.trim(),
        email: regForm.email.trim(),
        password: regForm.password,
      });
      navigate(getDefaultRouteForUser(usuario), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo completar el registro.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F172A] flex flex-col justify-center px-4 py-8 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(245,158,11,0.16),_transparent_45%)] pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="mb-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-[#F59E0B] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver al inicio
          </Link>
        </div>

        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-[#F59E0B] text-[#090D16] flex items-center justify-center shadow-lg shadow-amber-500/20 mb-3">
            <Truck className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Dely Veloz Express
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-400">
            Plataforma Logística DVC · Juliaca, Azángaro y Lampa
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl border border-slate-200/80 p-6 sm:p-7">
          {/* Selector de pestaña: Iniciar sesión / Nuevo cliente */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 mb-5">
            <button
              type="button"
              onClick={() => {
                setModo('login');
                setError('');
              }}
              className={`py-2 rounded-lg text-xs font-bold transition ${
                modo === 'login' ? 'bg-[#0F172A] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => {
                setModo('registro');
                setError('');
              }}
              className={`py-2 rounded-lg text-xs font-bold transition ${
                modo === 'registro' ? 'bg-[#0F172A] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Soy Cliente nuevo
            </button>
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {modo === 'login' ? (
            <>
              <div className="mb-5">
                <h2 className="font-display text-lg font-bold text-[#0F172A]">Bienvenido</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ingresa con tu correo o DNI para gestionar tus envíos o acceder al sistema.
                </p>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Correo electrónico o DNI
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      autoComplete="username"
                      value={identificador}
                      onChange={(e) => setIdentificador(e.target.value)}
                      placeholder="correo@ejemplo.com o DNI"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#F59E0B] focus:ring-2 focus:ring-[#F59E0B]/20 outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Contraseña</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#F59E0B] focus:ring-2 focus:ring-[#F59E0B]/20 outline-none transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 rounded-xl bg-[#F59E0B] hover:bg-amber-400 disabled:opacity-60 text-[#090D16] font-bold text-sm shadow-md shadow-amber-500/20 transition flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Validando acceso...
                    </>
                  ) : (
                    'Ingresar'
                  )}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="mb-4">
                <h2 className="font-display text-lg font-bold text-[#0F172A]">Registro rápido de Cliente</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Activación inmediata para registrar envíos y consultar tu historial.
                </p>
              </div>

              <form onSubmit={handleRegisterSubmit} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">DNI *</label>
                    <input
                      type="text"
                      maxLength={8}
                      value={regForm.dni}
                      onChange={(e) =>
                        setRegForm((p) => ({ ...p, dni: e.target.value.replace(/\D/g, '') }))
                      }
                      placeholder="8 dígitos"
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:border-[#F59E0B] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Celular</label>
                    <input
                      type="tel"
                      value={regForm.telefono}
                      onChange={(e) => setRegForm((p) => ({ ...p, telefono: e.target.value }))}
                      placeholder="9XXXXXXXX"
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:border-[#F59E0B] outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Nombres *</label>
                    <input
                      type="text"
                      value={regForm.nombres}
                      onChange={(e) => setRegForm((p) => ({ ...p, nombres: e.target.value }))}
                      placeholder="Tus nombres"
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:border-[#F59E0B] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Apellidos *</label>
                    <input
                      type="text"
                      value={regForm.apellidos}
                      onChange={(e) => setRegForm((p) => ({ ...p, apellidos: e.target.value }))}
                      placeholder="Tus apellidos"
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:border-[#F59E0B] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Correo electrónico *
                  </label>
                  <input
                    type="email"
                    value={regForm.email}
                    onChange={(e) => setRegForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="cliente@correo.com"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:border-[#F59E0B] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Contraseña (mín. 6 caracteres) *
                  </label>
                  <input
                    type="password"
                    value={regForm.password}
                    onChange={(e) => setRegForm((p) => ({ ...p, password: e.target.value }))}
                    placeholder="••••••••"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:border-[#F59E0B] outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 rounded-xl bg-[#F59E0B] hover:bg-amber-400 disabled:opacity-60 text-[#090D16] font-bold text-sm shadow-md shadow-amber-500/20 transition flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Creando cuenta...
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      Registrarme y enviar ahora
                    </>
                  )}
                </button>
              </form>
            </>
          )}

          <div className="mt-5 pt-4 border-t border-slate-100 text-center">
            <Link
              to="/solicitar-convenio"
              className="text-xs font-semibold text-slate-600 hover:text-[#0F172A] underline underline-offset-4"
            >
              ¿Tienes tienda o empresa? Solicita un convenio corporativo
            </Link>
          </div>
        </div>

        <p className="mt-6 text-center text-[11px] text-slate-500">
          Dely Veloz Express © {new Date().getFullYear()} · Acceso seguro con JWT
        </p>
      </div>
    </div>
  );
}
