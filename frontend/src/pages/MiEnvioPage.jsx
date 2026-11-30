import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  Box,
  Home,
  Store,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  QrCode,
  LogOut,
  Package,
  Truck,
  Copy,
  Loader2,
  Building2,
  UserCheck,
  RefreshCw,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ESTADO_MAP, ROLES, getUserRoleSlug } from '../utils/constants';

const FALLBACK_SEDES = [
  { id: 1, codigo: 'JUL-S1', nombre: 'Juliaca - Sector 1 (Centro)', ciudad: 'Juliaca', ubigeo: '211101' },
  { id: 2, codigo: 'JUL-S2', nombre: 'Juliaca - Sector 2 (Sur / Puno)', ciudad: 'Juliaca', ubigeo: '211101' },
  { id: 3, codigo: 'JUL-S3', nombre: 'Juliaca - Sector 3 (Norte / Cusco)', ciudad: 'Juliaca', ubigeo: '211101' },
  { id: 4, codigo: 'JUL-S4', nombre: 'Juliaca - Sector 4 (Oeste / Arequipa-Lampa)', ciudad: 'Juliaca', ubigeo: '211101' },
  { id: 5, codigo: 'AZA-01', nombre: 'Sede Azángaro', ciudad: 'Azángaro', ubigeo: '210201' },
  { id: 6, codigo: 'LAM-01', nombre: 'Sede Lampa', ciudad: 'Lampa', ubigeo: '210701' },
];

export default function MiEnvioPage({ initialView = 'nuevo' }) {
  const { user, isAuthenticated, login, registerCliente, logout } = useAuth();
  const navigate = useNavigate();

  const roleSlug = getUserRoleSlug(user);
  const esConvenio = roleSlug === ROLES.CONVENIO;
  const esCliente = roleSlug === ROLES.CLIENTE;

  const [vista, setVista] = useState(initialView); // 'nuevo' | 'historial'
  const [paso, setPaso] = useState(1);

  // Sedes reales desde MariaDB
  const [sedes, setSedes] = useState(FALLBACK_SEDES);

  // Paso 1: Datos del envío
  const [tipoContenido, setTipoContenido] = useState('paquete'); // 'documento' | 'paquete'
  const [descripcionContenido, setDescripcionContenido] = useState('');
  const [pesoKg, setPesoKg] = useState('1');
  const [cantidadPaquetes, setCantidadPaquetes] = useState('1');
  const [tipoDocumento, setTipoDocumento] = useState('DNI'); // 'DNI' | 'CE' | 'RUC'
  const [nroDocumento, setNroDocumento] = useState('');
  const [destinatarioNombre, setDestinatarioNombre] = useState('');
  const [destinatarioTelefono, setDestinatarioTelefono] = useState('');
  const [tipoEntrega, setTipoEntrega] = useState('domicilio'); // 'domicilio' | 'agencia'
  const [sedeOrigenId, setSedeOrigenId] = useState('1');
  const [sedeDestinoId, setSedeDestinoId] = useState('1');
  const [direccionDestino, setDireccionDestino] = useState('');
  const [referenciaDestino, setReferenciaDestino] = useState('');

  // Opciones especiales Convenio / Recojo a domicilio
  const [recojoDomicilio, setRecojoDomicilio] = useState(false);
  const [direccionRecojo, setDireccionRecojo] = useState('');
  const [horarioRecojo, setHorarioRecojo] = useState('Mañana (9:00 a 13:00)');
  const [montoCod, setMontoCod] = useState('0');

  // Tarifa calculada por API
  const [tarifaApi, setTarifaApi] = useState(null);

  // Auth inline para visitantes no logueados en Paso 2
  const [authTab, setAuthTab] = useState('register'); // 'register' | 'login'
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [quickReg, setQuickReg] = useState({
    dni: '',
    nombres: '',
    apellidos: '',
    telefono: '',
    email: '',
    password: '',
  });
  const [quickLogin, setQuickLogin] = useState({ identificador: '', password: '' });

  // Paso 3: Pago y confirmación
  const [metodoPago, setMetodoPago] = useState('yape'); // 'yape' | 'plin' | 'pendiente' | 'transferencia'
  const [enviando, setEnviando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [guiaGenerada, setGuiaGenerada] = useState(null);
  const [copiado, setCopiado] = useState(false);

  // Historial de envíos
  const [misEnvios, setMisEnvios] = useState([]);
  const [loadingEnvios, setLoadingEnvios] = useState(false);

  useEffect(() => {
    setVista(initialView);
  }, [initialView]);

  useEffect(() => {
    if (user?.sede_id) {
      setSedeOrigenId(String(user.sede_id));
    }
    if (esConvenio) {
      setRecojoDomicilio(true);
    }
  }, [user?.sede_id, esConvenio]);

  useEffect(() => {
    api
      .get('/public/sedes')
      .then(({ data }) => {
        if (data?.data?.length > 0) {
          setSedes(data.data);
        }
      })
      .catch(() => {});
  }, []);

  const cargarMisEnvios = useCallback(async () => {
    if (!isAuthenticated) {
      setMisEnvios([]);
      return;
    }
    setLoadingEnvios(true);
    try {
      const { data } = await api.get('/encomiendas/mis-envios');
      setMisEnvios(data.data || []);
    } catch {
      // Silencioso si no hay envíos aún
    } finally {
      setLoadingEnvios(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    cargarMisEnvios();
  }, [cargarMisEnvios]);

  // Calcular tarifa real desde backend
  useEffect(() => {
    if (!sedeOrigenId || !sedeDestinoId) return;
    let active = true;
    const pesoActual = tipoContenido === 'paquete' ? Math.max(0.5, Number(pesoKg) || 1) : 0.5;

    api
      .get('/public/tarifa', {
        params: {
          sede_origen_id: sedeOrigenId,
          sede_destino_id: sedeDestinoId,
          convenio_id: esConvenio && user?.convenio_id ? user.convenio_id : undefined,
          peso_kg: pesoActual,
          tipo_servicio: 'normal',
        },
      })
      .then(({ data }) => {
        if (active && data?.data) {
          setTarifaApi(data.data);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [sedeOrigenId, sedeDestinoId, pesoKg, tipoContenido, esConvenio, user?.convenio_id]);

  const precioCalculado = useMemo(() => {
    const baseApi = tarifaApi?.costo_envio_calculado;
    const base =
      baseApi !== undefined
        ? Number(baseApi)
        : (tipoEntrega === 'domicilio' ? 8.0 : 7.0) +
          (tipoContenido === 'paquete' ? Math.max(0, (Number(pesoKg) || 1) - 1) * 1.5 : 0);
    const recargoEntrega = tipoEntrega === 'domicilio' && baseApi !== undefined ? 1.5 : 0;
    const recargoRecojo = recojoDomicilio && !esConvenio ? 3.0 : 0;
    return Number((base + recargoEntrega + recargoRecojo).toFixed(2));
  }, [tarifaApi, tipoEntrega, tipoContenido, pesoKg, recojoDomicilio, esConvenio]);

  const sedeOrigenObj = sedes.find((s) => String(s.id) === String(sedeOrigenId)) || sedes[0];
  const sedeDestinoObj = sedes.find((s) => String(s.id) === String(sedeDestinoId)) || sedes[0];

  const validarPaso1 = () => {
    if (!nroDocumento.trim() || !destinatarioNombre.trim() || !destinatarioTelefono.trim()) {
      setErrorMsg('Completa el documento, nombre y teléfono del destinatario para continuar.');
      return false;
    }
    if (tipoEntrega === 'domicilio' && !direccionDestino.trim()) {
      setErrorMsg('Ingresa la dirección exacta de entrega a domicilio.');
      return false;
    }
    if (recojoDomicilio && !direccionRecojo.trim()) {
      setErrorMsg('Ingresa la dirección donde el motorizado recogerá el pedido.');
      return false;
    }
    setErrorMsg('');
    return true;
  };

  const irAlPaso2 = () => {
    if (validarPaso1()) {
      setPaso(2);
    }
  };

  const handleQuickRegister = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!/^\d{8}$/.test(quickReg.dni.trim())) {
      setAuthError('Ingresa un DNI válido de 8 dígitos.');
      return;
    }
    if (!quickReg.nombres.trim() || !quickReg.apellidos.trim() || !quickReg.email.trim()) {
      setAuthError('Completa tus nombres, apellidos y correo.');
      return;
    }
    if (quickReg.password.length < 6) {
      setAuthError('La contraseña debe tener mínimo 6 caracteres.');
      return;
    }
    setAuthLoading(true);
    try {
      await registerCliente({
        dni: quickReg.dni.trim(),
        nombres: quickReg.nombres.trim(),
        apellidos: quickReg.apellidos.trim(),
        telefono: quickReg.telefono.trim() || destinatarioTelefono.trim(),
        email: quickReg.email.trim(),
        password: quickReg.password,
      });
    } catch (err) {
      setAuthError(err.response?.data?.message || 'Error al crear tu cuenta');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleQuickLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!quickLogin.identificador.trim() || !quickLogin.password) {
      setAuthError('Ingresa tu correo/DNI y contraseña.');
      return;
    }
    setAuthLoading(true);
    try {
      await login(quickLogin.identificador.trim(), quickLogin.password);
    } catch (err) {
      setAuthError(err.response?.data?.message || 'Credenciales incorrectas.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleConfirmarEnvio = async () => {
    if (!isAuthenticated) {
      setErrorMsg('Inicia sesión o regístrate en el paso anterior para emitir tu guía.');
      setPaso(2);
      return;
    }

    setEnviando(true);
    setErrorMsg('');

    const descFinal =
      descripcionContenido.trim() ||
      (tipoContenido === 'documento' ? 'Sobre / Documento' : 'Paquete estándar');

    const direccionFinal =
      tipoEntrega === 'domicilio'
        ? direccionDestino.trim()
        : `Recojo en agencia: ${sedeDestinoObj?.nombre || 'Sede DVC'}`;

    const notas = [
      recojoDomicilio
        ? `SOLICITA RECOJO A DOMICILIO (${horarioRecojo}): ${direccionRecojo.trim()}`
        : null,
      tipoEntrega === 'agencia' ? 'Modalidad: Recojo en agencia destino' : 'Modalidad: Entrega a domicilio',
    ]
      .filter(Boolean)
      .join(' | ');

    const payload = {
      sede_origen_id: Number(sedeOrigenId),
      sede_destino_id: Number(sedeDestinoId),
      descripcion_contenido: descFinal,
      peso_kg: tipoContenido === 'paquete' ? Number(pesoKg) || 1 : 0.5,
      cantidad_paquetes: Number(cantidadPaquetes) || 1,
      direccion_entrega: direccionFinal,
      referencia_entrega: tipoEntrega === 'domicilio' ? referenciaDestino.trim() || null : null,
      ubigeo_entrega: sedeDestinoObj?.ubigeo || '211101',
      telefono_contacto: destinatarioTelefono.trim(),
      monto_cobrar_cod: esConvenio ? Number(montoCod || 0) : 0,
      costo_envio: precioCalculado,
      quien_paga_envio: esConvenio
        ? 'convenio'
        : metodoPago === 'pendiente'
          ? 'destinatario'
          : 'remitente',
      metodo_pago_cobrado: metodoPago === 'convenio_cta' ? 'pendiente' : metodoPago,
      observaciones: notas,
      destinatario: {
        tipo_documento: tipoDocumento,
        numero_documento: nroDocumento.trim(),
        nombres_razon_social: destinatarioNombre.trim(),
        telefono: destinatarioTelefono.trim(),
      },
    };

    try {
      const { data } = await api.post('/encomiendas', payload);
      const creada = data.data;
      setGuiaGenerada({
        codigo: creada.codigo_tracking,
        monto: Number(creada.costo_envio || precioCalculado),
        modalidad: tipoEntrega,
        metodoPago,
        origen: creada.sedeOrigen?.nombre || sedeOrigenObj?.nombre,
        destino: creada.sedeDestino?.nombre || sedeDestinoObj?.nombre,
        recojoDomicilio,
      });
      setPaso(4);
      await cargarMisEnvios();
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || 'No se pudo registrar tu envío. Verifica los datos.'
      );
    } finally {
      setEnviando(false);
    }
  };

  const resetearFormulario = () => {
    setPaso(1);
    setGuiaGenerada(null);
    setDescripcionContenido('');
    setNroDocumento('');
    setDestinatarioNombre('');
    setDestinatarioTelefono('');
    setDireccionDestino('');
    setReferenciaDestino('');
    setDireccionRecojo('');
    setMontoCod('0');
    setErrorMsg('');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const copiarCodigo = (code) => {
    navigator.clipboard?.writeText(code);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1800);
  };

  return (
    <PublicLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28">
        {/* Barra superior de sesión del portal Cliente / Convenio */}
        {isAuthenticated && (
          <div className="mb-6 bg-[#0F172A] text-white rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-[#F59E0B] text-[#090D16] flex items-center justify-center shrink-0">
                {esConvenio ? <Building2 className="w-6 h-6" /> : <UserCheck className="w-6 h-6" />}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-display font-bold text-base truncate">
                    {esConvenio && user?.convenio
                      ? user.convenio.nombre_comercial
                      : `${user?.nombres || ''} ${user?.apellidos || ''}`.trim()}
                  </p>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F59E0B] text-[#090D16]">
                    {esConvenio ? 'Portal Convenio' : esCliente ? 'Cliente' : user?.rol?.nombre}
                  </span>
                </div>
                <p className="text-xs text-slate-300 truncate mt-0.5">
                  {esConvenio && user?.convenio
                    ? `RUC ${user.convenio.ruc} · Recojo a domicilio habilitado`
                    : `${user?.email || ''} · Envío rápido y seguimiento`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setVista('nuevo')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  vista === 'nuevo'
                    ? 'bg-[#F59E0B] text-[#090D16]'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
              >
                Nuevo envío
              </button>
              <button
                type="button"
                onClick={() => {
                  setVista('historial');
                  cargarMisEnvios();
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                  vista === 'historial'
                    ? 'bg-[#F59E0B] text-[#090D16]'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                Mis envíos ({misEnvios.length})
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600/20 text-rose-200 border border-rose-500/30 hover:bg-rose-600/30 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Cerrar sesión
              </button>
            </div>
          </div>
        )}

        {/* Encabezado de página */}
        <div className="mb-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
              {esConvenio ? 'Portal de Despachos Convenio' : 'Portal de Envío Rápido'}
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A] mt-0.5">
              {vista === 'historial'
                ? 'Historial de mis envíos'
                : esConvenio
                  ? 'Programa tu envío o recojo a domicilio'
                  : 'Registra tu envío en 3 pasos'}
            </h1>
          </div>

          {!isAuthenticated && (
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-lg bg-[#0F172A] text-white hover:bg-slate-800 transition-colors"
              >
                Inicia sesión o regístrate
              </Link>
              <Link
                to="/solicitar-convenio"
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors"
              >
                ¿Envías seguido? Solicita Convenio
              </Link>
            </div>
          )}
        </div>

        {/* VISTA HISTORIAL: Mis Envíos */}
        {vista === 'historial' ? (
          <div className="space-y-4">
            {!isAuthenticated ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
                <Package className="w-10 h-10 text-slate-300 mx-auto" />
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  Inicia sesión para ver tus envíos
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Accede con tu cuenta de cliente o convenio para consultar tu historial y estados.
                </p>
                <Link
                  to="/login"
                  className="inline-block px-5 py-2.5 rounded-xl bg-[#F59E0B] text-[#090D16] font-bold text-sm"
                >
                  Ir a iniciar sesión
                </Link>
              </div>
            ) : loadingEnvios ? (
              <div className="py-14 flex justify-center">
                <Loader2 className="w-7 h-7 animate-spin text-[#F59E0B]" />
              </div>
            ) : misEnvios.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
                <Package className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="font-display font-bold text-[#0F172A]">Aún no tienes envíos registrados</p>
                <p className="text-xs text-slate-500">
                  Crea tu primer envío en 3 pasos y obtén tu código de seguimiento al instante.
                </p>
                <button
                  type="button"
                  onClick={() => setVista('nuevo')}
                  className="px-5 py-2.5 rounded-xl bg-[#F59E0B] text-[#090D16] font-bold text-sm cursor-pointer"
                >
                  Registrar mi primer envío
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={cargarMisEnvios}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Actualizar estados
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {misEnvios.map((env) => {
                    const est = ESTADO_MAP[env.estado_actual] || {
                      label: env.estado_actual,
                      color: 'bg-slate-100 text-slate-700 border-slate-200',
                    };
                    return (
                      <div
                        key={env.id}
                        className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-2xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-extrabold text-sm text-[#0F172A]">
                                {env.codigo_tracking}
                              </span>
                              <button
                                type="button"
                                onClick={() => copiarCodigo(env.codigo_tracking)}
                                title="Copiar código"
                                className="text-slate-400 hover:text-slate-700 cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {new Date(env.created_at).toLocaleString('es-PE', {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                              })}
                            </p>
                          </div>
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${est.color}`}>
                            {est.label}
                          </span>
                        </div>

                        <div className="bg-[#F8FAFC] rounded-xl p-3 border border-slate-100 text-xs space-y-1">
                          <p className="font-semibold text-[#0F172A]">
                            Destinatario: {env.destinatario?.nombres_razon_social}
                          </p>
                          <p className="text-slate-600">
                            Ruta: {env.sedeOrigen?.nombre || 'Origen'} →{' '}
                            {env.sedeDestino?.nombre || 'Destino'}
                          </p>
                          <p className="text-slate-600 truncate">Dirección: {env.direccion_entrega}</p>
                          {env.observaciones && (
                            <p className="text-amber-700 font-medium">{env.observaciones}</p>
                          )}
                        </div>

                        <div className="flex items-center justify-between text-xs pt-1">
                          <span className="text-slate-500">
                            Contenido: <strong className="text-slate-800">{env.descripcion_contenido}</strong>
                          </span>
                          <span className="font-mono font-bold text-[#0F172A]">
                            S/ {Number(env.costo_envio || 0).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : paso === 4 && guiaGenerada ? (
          /* PASO 4: Guía generada con éxito */
          <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-2xl mx-auto text-center shadow-xs">
            <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8 text-emerald-600" />
            </div>
            <h2 className="font-display text-2xl font-extrabold text-[#0F172A]">
              ¡Envío registrado con éxito!
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Guarda tu código de guía para rastrearlo en línea en cualquier momento.
            </p>

            <div className="mt-6 bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-left">
                <span className="text-xs font-semibold text-slate-500 uppercase">
                  Código de guía
                </span>
                <div className="flex items-center gap-2 mt-0.5">
                  <p className="text-2xl font-extrabold font-mono text-[#0F172A] tracking-wide">
                    {guiaGenerada.codigo}
                  </p>
                  <button
                    type="button"
                    onClick={() => copiarCodigo(guiaGenerada.codigo)}
                    className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
                    title="Copiar código"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
                {copiado && <span className="text-[11px] text-emerald-600 font-semibold">¡Copiado!</span>}
                <p className="text-xs text-slate-600 mt-1">
                  Destinatario: <strong className="text-[#0F172A]">{destinatarioNombre}</strong>
                </p>
                <p className="text-xs text-slate-600">
                  Ruta: {guiaGenerada.origen} → {guiaGenerada.destino} · Total:{' '}
                  <strong className="font-mono text-[#0F172A]">
                    S/ {Number(guiaGenerada.monto).toFixed(2)}
                  </strong>
                </p>
                {guiaGenerada.recojoDomicilio && (
                  <p className="text-xs text-amber-700 font-semibold mt-1">
                    Recojo a domicilio solicitado ({horarioRecojo})
                  </p>
                )}
              </div>
              <div className="w-24 h-24 rounded-xl bg-white border border-slate-200 flex flex-col items-center justify-center text-slate-700 shrink-0">
                <QrCode className="w-10 h-10 text-[#0F172A]" />
                <span className="text-[10px] font-mono font-semibold mt-1">QR DVC</span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setVista('historial');
                  cargarMisEnvios();
                }}
                className="px-5 py-2.5 rounded-lg bg-[#F59E0B] hover:bg-amber-400 text-[#090D16] font-bold text-sm transition-colors cursor-pointer"
              >
                Ver mis envíos
              </button>
              <Link
                to="/"
                className="px-5 py-2.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white font-semibold text-sm transition-colors"
              >
                Ir al rastreador público
              </Link>
              <button
                type="button"
                onClick={resetearFormulario}
                className="px-5 py-2.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold text-sm transition-colors cursor-pointer"
              >
                Crear otro envío
              </button>
            </div>
          </div>
        ) : (
          /* ASISTENTE DE 3 PASOS */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Barra lateral izquierda de progreso (3 pasos) */}
            <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              {[
                { num: 1, titulo: 'Registra tu envío', desc: 'Contenido, destinatario y entrega' },
                { num: 2, titulo: 'Confirma tu envío', desc: 'Revisa los datos y la ruta' },
                { num: 3, titulo: 'Paga tu envío', desc: 'Elige cómo deseas cancelar' },
              ].map((item) => {
                const activo = paso === item.num;
                const completado = paso > item.num;
                return (
                  <div
                    key={item.num}
                    className={`flex items-start gap-3.5 p-3.5 rounded-xl border transition-colors ${
                      activo
                        ? 'bg-amber-50/70 border-[#F59E0B]'
                        : completado
                          ? 'bg-slate-50 border-slate-200'
                          : 'bg-white border-transparent'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
                        activo
                          ? 'bg-[#F59E0B] text-[#090D16]'
                          : completado
                            ? 'bg-[#0F172A] text-white'
                            : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {completado ? '✓' : item.num}
                    </div>
                    <div>
                      <p
                        className={`font-display text-sm font-bold ${
                          activo ? 'text-[#090D16]' : 'text-slate-700'
                        }`}
                      >
                        {item.titulo}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                );
              })}

              <div className="pt-3 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
                <ShieldCheck className="w-4 h-4 text-slate-700 shrink-0" />
                <span>Trazabilidad real y código de guía DVC al instante.</span>
              </div>
            </aside>

            {/* Panel principal de pasos */}
            <div className="lg:col-span-8 space-y-6">
              {errorMsg && (
                <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
                  {errorMsg}
                </div>
              )}

              {/* PASO 1 */}
              {paso === 1 && (
                <div className="space-y-6">
                  {/* Bloque 1A: Contenido */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-6">
                    <h2 className="font-display text-base font-bold text-[#0F172A]">
                      1. ¿Qué enviamos hoy?
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Selecciona el tipo de envío para calcular la tarifa real.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                      <button
                        type="button"
                        onClick={() => setTipoContenido('documento')}
                        className={`p-4 rounded-xl border-2 text-left flex items-center gap-3.5 transition-all cursor-pointer ${
                          tipoContenido === 'documento'
                            ? 'border-[#F59E0B] bg-amber-50/40'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-lg bg-[#0F172A] text-[#F59E0B] flex items-center justify-center shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-bold text-sm text-[#0F172A]">Documento</p>
                          <p className="text-xs text-slate-500">Sobres, contratos, trámites</p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setTipoContenido('paquete')}
                        className={`p-4 rounded-xl border-2 text-left flex items-center gap-3.5 transition-all cursor-pointer ${
                          tipoContenido === 'paquete'
                            ? 'border-[#F59E0B] bg-amber-50/40'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-lg bg-[#0F172A] text-[#F59E0B] flex items-center justify-center shrink-0">
                          <Box className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-bold text-sm text-[#0F172A]">Paquete</p>
                          <p className="text-xs text-slate-500">Cajas, bolsas, encomiendas</p>
                        </div>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4 pt-4 border-t border-slate-100">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Descripción breve del contenido
                        </label>
                        <input
                          type="text"
                          value={descripcionContenido}
                          onChange={(e) => setDescripcionContenido(e.target.value)}
                          placeholder={
                            tipoContenido === 'documento'
                              ? 'Ej. Contrato firmado / Folder'
                              : 'Ej. Ropa, repuestos, calzado'
                          }
                          className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                        />
                      </div>

                      {tipoContenido === 'paquete' && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Peso estimado (kg)
                          </label>
                          <input
                            type="number"
                            min="0.5"
                            step="0.5"
                            value={pesoKg}
                            onChange={(e) => setPesoKg(e.target.value)}
                            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                          />
                        </div>
                      )}
                    </div>

                    {esConvenio && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-100">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Cantidad de paquetes
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={cantidadPaquetes}
                            onChange={(e) => setCantidadPaquetes(e.target.value)}
                            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono text-[#0F172A]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Monto a cobrar contraentrega (COD S/)
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.50"
                            value={montoCod}
                            onChange={(e) => setMontoCod(e.target.value)}
                            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono text-[#0F172A]"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Opción de Recojo a Domicilio (destacada para Convenios y disponible para clientes) */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={recojoDomicilio}
                        onChange={(e) => setRecojoDomicilio(e.target.checked)}
                        className="mt-1 w-4 h-4 accent-[#F59E0B]"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <Truck className="w-4 h-4 text-[#F59E0B]" />
                          <span className="font-display text-sm font-bold text-[#0F172A]">
                            Solicitar recojo a domicilio / tienda
                          </span>
                          {esConvenio && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-[#090D16]">
                              Incluido en Convenio
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Un motorizado pasará por tu dirección para recoger el paquete.
                        </p>
                      </div>
                    </label>

                    {recojoDomicilio && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Dirección de recojo *
                          </label>
                          <input
                            type="text"
                            value={direccionRecojo}
                            onChange={(e) => setDireccionRecojo(e.target.value)}
                            placeholder="Ej. Jr. Loreto Mza N Lote 4, Juliaca"
                            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0F172A]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Turno de recojo
                          </label>
                          <select
                            value={horarioRecojo}
                            onChange={(e) => setHorarioRecojo(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white text-[#0F172A]"
                          >
                            <option value="Mañana (9:00 a 13:00)">Mañana (9:00 - 13:00)</option>
                            <option value="Tarde (14:00 a 18:00)">Tarde (14:00 - 18:00)</option>
                          </select>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Bloque 1B: Destinatario */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-6">
                    <h2 className="font-display text-base font-bold text-[#0F172A]">
                      Datos del destinatario
                    </h2>

                    <div className="flex gap-2 mt-4">
                      {['DNI', 'CE', 'RUC'].map((doc) => (
                        <button
                          key={doc}
                          type="button"
                          onClick={() => setTipoDocumento(doc)}
                          className={`px-4 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                            tipoDocumento === doc
                              ? 'bg-[#0F172A] text-white border-[#0F172A]'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {doc}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          N° de {tipoDocumento} *
                        </label>
                        <input
                          type="text"
                          value={nroDocumento}
                          onChange={(e) => setNroDocumento(e.target.value)}
                          placeholder={tipoDocumento === 'DNI' ? 'Ej. 71234567' : 'N° Documento'}
                          className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Nombres y apellidos *
                        </label>
                        <input
                          type="text"
                          value={destinatarioNombre}
                          onChange={(e) => setDestinatarioNombre(e.target.value)}
                          placeholder="Quien recibe el envío"
                          className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Celular / WhatsApp *
                        </label>
                        <input
                          type="tel"
                          value={destinatarioTelefono}
                          onChange={(e) => setDestinatarioTelefono(e.target.value)}
                          placeholder="9XXXXXXXX"
                          className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Bloque 1C: Ruta y Modalidad de entrega */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-6">
                    <h2 className="font-display text-base font-bold text-[#0F172A]">
                      Ruta y entrega
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                      <button
                        type="button"
                        onClick={() => setTipoEntrega('domicilio')}
                        className={`p-4 rounded-xl border-2 text-left flex items-center gap-3.5 transition-all cursor-pointer ${
                          tipoEntrega === 'domicilio'
                            ? 'border-[#F59E0B] bg-amber-50/40'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <Home className="w-5 h-5 text-[#0F172A] shrink-0" />
                        <div>
                          <p className="font-bold text-sm text-[#0F172A]">A domicilio</p>
                          <p className="text-xs text-slate-500">Entrega directa a dirección</p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setTipoEntrega('agencia')}
                        className={`p-4 rounded-xl border-2 text-left flex items-center gap-3.5 transition-all cursor-pointer ${
                          tipoEntrega === 'agencia'
                            ? 'border-[#F59E0B] bg-amber-50/40'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <Store className="w-5 h-5 text-[#0F172A] shrink-0" />
                        <div>
                          <p className="font-bold text-sm text-[#0F172A]">En agencia Dely Veloz</p>
                          <p className="text-xs text-slate-500">Recojo en sede de destino</p>
                        </div>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Sede de origen
                        </label>
                        <select
                          value={sedeOrigenId}
                          onChange={(e) => setSedeOrigenId(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0F172A] bg-white focus:outline-none focus:border-[#0F172A]"
                        >
                          {sedes.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.nombre}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Sede / Zona destino
                        </label>
                        <select
                          value={sedeDestinoId}
                          onChange={(e) => setSedeDestinoId(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0F172A] bg-white focus:outline-none focus:border-[#0F172A]"
                        >
                          {sedes.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.nombre}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {tipoEntrega === 'domicilio' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Dirección exacta de entrega *
                          </label>
                          <input
                            type="text"
                            value={direccionDestino}
                            onChange={(e) => setDireccionDestino(e.target.value)}
                            placeholder="Jr. / Av. / Urbanización / N°"
                            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Referencia (opcional)
                          </label>
                          <input
                            type="text"
                            value={referenciaDestino}
                            onChange={(e) => setReferenciaDestino(e.target.value)}
                            placeholder="Fachada, parque cercano o indicación"
                            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={irAlPaso2}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#F59E0B] hover:bg-amber-400 text-[#090D16] font-bold text-sm transition-colors cursor-pointer"
                    >
                      <span>Continuar a confirmación</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* PASO 2: Confirmación */}
              {paso === 2 && (
                <div className="space-y-5">
                  <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
                    <h2 className="font-display text-lg font-bold text-[#0F172A]">
                      2. Confirma los detalles de tu envío
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-[#F8FAFC] p-4 rounded-xl border border-slate-200">
                      <div>
                        <p className="text-xs text-slate-500">Contenido</p>
                        <p className="font-bold text-[#0F172A]">
                          {descripcionContenido.trim() ||
                            (tipoContenido === 'paquete' ? 'Paquete' : 'Documento')}{' '}
                          {tipoContenido === 'paquete' ? `(${pesoKg} kg)` : ''}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Modalidad</p>
                        <p className="font-bold text-[#0F172A]">
                          {tipoEntrega === 'domicilio' ? 'Entrega a domicilio' : 'Recojo en agencia'}
                        </p>
                        {recojoDomicilio && (
                          <p className="text-xs text-amber-700 font-semibold">
                            Recojo: {direccionRecojo} ({horarioRecojo})
                          </p>
                        )}
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Destinatario</p>
                        <p className="font-bold text-[#0F172A]">{destinatarioNombre}</p>
                        <p className="text-xs font-mono text-slate-600">
                          {tipoDocumento}: {nroDocumento} · Tel: {destinatarioTelefono}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Ruta</p>
                        <p className="font-bold text-[#0F172A]">
                          {sedeOrigenObj?.nombre} → {sedeDestinoObj?.nombre}
                        </p>
                        {tipoEntrega === 'domicilio' && (
                          <p className="text-xs text-slate-600">{direccionDestino}</p>
                        )}
                      </div>
                    </div>

                    {/* Si aún no ha iniciado sesión, acceso rápido inline */}
                    {!isAuthenticated && (
                      <div className="border border-amber-300 bg-amber-50/50 rounded-xl p-5 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                          <div>
                            <h3 className="font-display text-sm font-bold text-[#0F172A]">
                              Identifícate para generar tu código de guía
                            </h3>
                            <p className="text-xs text-slate-600">
                              Regístrate en segundos (activación inmediata) o inicia sesión.
                            </p>
                          </div>
                          <div className="inline-flex bg-white border border-slate-200 rounded-lg p-0.5 text-xs font-bold self-start">
                            <button
                              type="button"
                              onClick={() => {
                                setAuthTab('register');
                                setAuthError('');
                              }}
                              className={`px-3 py-1 rounded-md cursor-pointer ${
                                authTab === 'register' ? 'bg-[#0F172A] text-white' : 'text-slate-600'
                              }`}
                            >
                              Registrarme
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setAuthTab('login');
                                setAuthError('');
                              }}
                              className={`px-3 py-1 rounded-md cursor-pointer ${
                                authTab === 'login' ? 'bg-[#0F172A] text-white' : 'text-slate-600'
                              }`}
                            >
                              Ya tengo cuenta
                            </button>
                          </div>
                        </div>

                        {authError && (
                          <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                            {authError}
                          </div>
                        )}

                        {authTab === 'register' ? (
                          <form onSubmit={handleQuickRegister} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <input
                              type="text"
                              maxLength={8}
                              value={quickReg.dni}
                              onChange={(e) =>
                                setQuickReg((p) => ({ ...p, dni: e.target.value.replace(/\D/g, '') }))
                              }
                              placeholder="Tu DNI (8 dígitos)"
                              className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                            />
                            <input
                              type="text"
                              value={quickReg.nombres}
                              onChange={(e) => setQuickReg((p) => ({ ...p, nombres: e.target.value }))}
                              placeholder="Tus nombres"
                              className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                            />
                            <input
                              type="text"
                              value={quickReg.apellidos}
                              onChange={(e) => setQuickReg((p) => ({ ...p, apellidos: e.target.value }))}
                              placeholder="Tus apellidos"
                              className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                            />
                            <input
                              type="email"
                              value={quickReg.email}
                              onChange={(e) => setQuickReg((p) => ({ ...p, email: e.target.value }))}
                              placeholder="Correo electrónico"
                              className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                            />
                            <input
                              type="password"
                              value={quickReg.password}
                              onChange={(e) => setQuickReg((p) => ({ ...p, password: e.target.value }))}
                              placeholder="Contraseña (mín. 6)"
                              className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                            />
                            <button
                              type="submit"
                              disabled={authLoading}
                              className="px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                            >
                              {authLoading ? 'Registrando...' : 'Crear cuenta y continuar'}
                            </button>
                          </form>
                        ) : (
                          <form onSubmit={handleQuickLogin} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <input
                              type="text"
                              value={quickLogin.identificador}
                              onChange={(e) =>
                                setQuickLogin((p) => ({ ...p, identificador: e.target.value }))
                              }
                              placeholder="Correo o DNI"
                              className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                            />
                            <input
                              type="password"
                              value={quickLogin.password}
                              onChange={(e) =>
                                setQuickLogin((p) => ({ ...p, password: e.target.value }))
                              }
                              placeholder="Contraseña"
                              className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                            />
                            <button
                              type="submit"
                              disabled={authLoading}
                              className="px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                            >
                              {authLoading ? 'Ingresando...' : 'Iniciar sesión'}
                            </button>
                          </form>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2">
                      <button
                        type="button"
                        onClick={() => setPaso(1)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Editar datos</span>
                      </button>
                      <button
                        type="button"
                        disabled={!isAuthenticated}
                        onClick={() => setPaso(3)}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#F59E0B] hover:bg-amber-400 disabled:opacity-50 text-[#090D16] font-bold text-sm transition-colors cursor-pointer"
                      >
                        <span>Ir al pago</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* PASO 3: Pago */}
              {paso === 3 && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
                  <h2 className="font-display text-lg font-bold text-[#0F172A]">
                    3. Selecciona tu método de pago
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => setMetodoPago('yape')}
                      className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                        metodoPago === 'yape' || metodoPago === 'plin'
                          ? 'border-[#F59E0B] bg-amber-50/40'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <p className="font-bold text-sm text-[#0F172A]">Yape / Plin / Transferencia</p>
                      <p className="text-xs text-slate-500 mt-1">
                        Pago rápido digital al confirmar tu guía.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMetodoPago('pendiente')}
                      className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                        metodoPago === 'pendiente'
                          ? 'border-[#F59E0B] bg-amber-50/40'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <p className="font-bold text-sm text-[#0F172A]">
                        {esConvenio
                          ? 'Facturación / Liquidación Convenio'
                          : 'Pago en agencia / al entregar'}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {esConvenio
                          ? 'Se descuenta o liquida según la modalidad de tu convenio.'
                          : 'Cancela en ventanilla o al recibir el pedido.'}
                      </p>
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => setPaso(2)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Volver</span>
                    </button>
                    <button
                      type="button"
                      disabled={enviando}
                      onClick={handleConfirmarEnvio}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0F172A] hover:bg-slate-800 disabled:opacity-60 text-white font-bold text-sm transition-colors cursor-pointer"
                    >
                      <span>{enviando ? 'Generando guía...' : 'Confirmar y generar guía'}</span>
                      <CheckCircle2 className="w-4 h-4 text-[#F59E0B]" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Barra inferior fija con cálculo dinámico del precio */}
      {vista === 'nuevo' && paso < 4 && (
        <div className="fixed bottom-0 inset-x-0 z-20 bg-[#0F172A] text-white border-t border-slate-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <div className="text-xs sm:text-sm text-slate-300 truncate pr-3">
              <span>
                Tarifa estimada ({sedeOrigenObj?.ciudad} → {sedeDestinoObj?.ciudad})
              </span>
            </div>
            <div className="flex items-baseline gap-2 shrink-0">
              <span className="text-xs uppercase tracking-wider text-[#F59E0B] font-semibold">
                Total
              </span>
              <span className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-white">
                S/. {precioCalculado.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      )}
    </PublicLayout>
  );
}
