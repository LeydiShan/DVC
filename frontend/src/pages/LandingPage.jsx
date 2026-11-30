import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import api from '../services/api';

// Coloca tus imágenes reales en: frontend/public/images/...
const IMAGENES = {
  heroBanner: '/images/hero-flota.jpg',
  cardCotiza: '/images/card-cotiza.png',
  cardRegistra: '/images/card-registra.png',
  cardAgencias: '/images/card-agencias.png',
  bannerEmprendedores: '/images/banner-emprendedores.jpg',
  bannerCorporativo: '/images/banner-corporativo.jpg',
  bannerMetricas: '/images/banner-metricas.jpg',
  servicioRegular: '/images/srv-regular.png',
  servicioDestino: '/images/srv-destino.png',
  servicioRecojo: '/images/srv-recojo.png',
  servicioCarga: '/images/srv-carga.png',
  noticia1: '/images/noticia-1.jpg',
  noticia2: '/images/noticia-2.jpg',
  noticia3: '/images/noticia-3.jpg',
  noticia4: '/images/noticia-4.jpg',
};

const SERVICIOS = [
  {
    titulo: 'Envío Estándar',
    descripcion: 'Despacho ágil de paquetes y documentos con seguimiento por código.',
    imagen: IMAGENES.servicioRegular,
    to: '/mi-envio',
    badge: '01',
  },
  {
    titulo: 'Pago en Destino',
    descripcion: 'Coordina la entrega y el pago según la modalidad acordada.',
    imagen: IMAGENES.servicioDestino,
    to: '/mi-envio',
    badge: '02',
  },
  {
    titulo: 'Recojo a Domicilio',
    descripcion: 'Programación de recojos para tiendas, emprendedores y convenios.',
    imagen: IMAGENES.servicioRecojo,
    to: '/solicitar-convenio',
    badge: '03',
  },
  {
    titulo: 'Carga y Encomiendas',
    descripcion: 'Traslado de bultos y pedidos de mayor volumen con control en ruta.',
    imagen: IMAGENES.servicioCarga,
    to: '/solicitar-convenio',
    badge: '04',
  },
];

const NOVEDADES = [
  {
    fecha: 'Actualizado',
    titulo: 'Registro rápido de envíos en línea',
    resumen: 'Completa los datos del destinatario y genera tu código de seguimiento al instante.',
    imagen: IMAGENES.noticia1,
    to: '/mi-envio',
    accent: 'from-[#0F172A] to-slate-800',
  },
  {
    fecha: 'Convenios',
    titulo: 'Afiliación para emprendedores y tiendas',
    resumen: 'Solicita evaluación para acceder a recojos programados y tarifas por frecuencia.',
    imagen: IMAGENES.noticia2,
    to: '/solicitar-convenio',
    accent: 'from-amber-500 to-amber-600',
  },
  {
    fecha: 'Seguimiento',
    titulo: 'Rastreo en tiempo real por código',
    resumen: 'Consulta el estado de tu encomienda desde la portada ingresando tu número de guía.',
    imagen: IMAGENES.noticia3,
    to: '/#rastreo-box',
    accent: 'from-slate-800 to-[#0F172A]',
  },
  {
    fecha: 'Cobertura',
    titulo: 'Atención en agencia y reparto local',
    resumen: 'Entregas en punto de agencia o a domicilio en Juliaca, Azángaro y Lampa.',
    imagen: IMAGENES.noticia4,
    to: '/mi-envio',
    accent: 'from-[#0F172A] via-slate-800 to-amber-900',
  },
];

function CuadroImagen({ src, alt, className = '', fallbackVariant = 'dark', badge = '' }) {
  const [rota, setRota] = useState(false);

  if (!src || rota) {
    const bgClass =
      fallbackVariant === 'amber'
        ? 'bg-gradient-to-br from-amber-100 via-amber-50 to-white border border-amber-200/80'
        : fallbackVariant === 'light'
          ? 'bg-gradient-to-br from-slate-100 via-slate-50 to-amber-50/40 border border-slate-200/80'
          : 'bg-gradient-to-br from-[#0F172A] via-slate-800 to-[#0F172A]';

    return (
      <div
        aria-hidden="true"
        className={`relative overflow-hidden flex items-center justify-center select-none ${bgClass} ${className}`}
      >
        <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-[#F59E0B]/15 blur-xl" />
        <div className="absolute -left-6 -bottom-6 w-24 h-24 rounded-full bg-[#F59E0B]/10 blur-xl" />
        {badge ? (
          <span
            className={`relative z-10 font-display text-xs font-extrabold tracking-widest uppercase ${
              fallbackVariant === 'dark' ? 'text-[#F59E0B]/80' : 'text-[#0F172A]/60'
            }`}
          >
            {badge}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setRota(true)}
      className={`object-cover ${className}`}
    />
  );
}

export default function LandingPage() {
  const [codigo, setCodigo] = useState('');
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState('');
  const [ayudaCodigo, setAyudaCodigo] = useState(false);

  const handleRastrear = async (e) => {
    e.preventDefault();
    const cleanCode = codigo.trim().toUpperCase();
    if (!cleanCode) return;

    setLoading(true);
    setError('');
    setResultado(null);

    try {
      const { data } = await api.get(`/public/rastreo/${encodeURIComponent(cleanCode)}`);
      setResultado(data);
    } catch (err) {
      setError(
        err.response?.data?.message || 'No se encontró ningún envío con ese código. Verifica tu guía.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      {/* Hero con imagen de fondo + buscador de rastreo + 3 accesos */}
      <section className="relative bg-[#0F172A] text-white">
        <div className="relative min-h-[460px] flex items-center overflow-hidden">
          <CuadroImagen
            src={IMAGENES.heroBanner}
            alt="Flota y reparto Dely Veloz Express"
            fallbackVariant="dark"
            className="absolute inset-0 w-full h-full opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0F172A]/85 via-[#0F172A]/75 to-[#0F172A]/95" />

          <div className="relative z-10 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12">
            <div className="max-w-xl mb-8">
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
                Nos movemos por ti
              </h1>
              <p className="mt-2.5 text-base sm:text-lg text-slate-200">
                Para lograr que tus envíos sean{' '}
                <strong className="text-[#F59E0B] font-bold">simples, puntuales y seguros</strong>.
              </p>
            </div>

            {/* Caja de rastreo */}
            <div
              id="rastreo-box"
              className="max-w-3xl mx-auto bg-slate-900/90 backdrop-blur-xs border border-white/15 rounded-2xl p-5 sm:p-6 shadow-xl"
            >
              <p className="font-display text-center text-base sm:text-lg font-bold text-white mb-3">
                Rastrea tu envío
              </p>

              <form
                onSubmit={handleRastrear}
                className="bg-white rounded-lg pl-4 pr-1.5 py-1.5 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value)}
                  placeholder="Ingresa tu código de seguimiento (ej. DVC-20261130-CLI001)..."
                  className="flex-1 py-2 text-sm sm:text-base font-mono uppercase text-[#0F172A] placeholder:font-sans placeholder:normal-case placeholder:text-slate-400 focus:outline-none bg-transparent"
                />
                <button
                  type="submit"
                  disabled={loading}
                  aria-label="Buscar guía"
                  className="w-10 h-10 rounded-md bg-[#F59E0B] hover:bg-amber-400 disabled:opacity-60 text-[#090D16] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <Search className="w-4 h-4 stroke-[2.5]" />
                </button>
              </form>

              <div className="text-center mt-2.5">
                <button
                  type="button"
                  onClick={() => setAyudaCodigo((v) => !v)}
                  className="text-xs text-slate-300 hover:text-[#F59E0B] underline underline-offset-4 cursor-pointer"
                >
                  ¿Dónde está mi código de seguimiento?
                </button>
                {ayudaCodigo && (
                  <p className="mt-1.5 text-xs text-slate-300">
                    Aparece en tu comprobante de registro o guía emitida por Dely Veloz Express.
                  </p>
                )}
              </div>

              {error && (
                <div className="mt-4 px-4 py-2.5 rounded-lg bg-red-950/90 border border-red-700/60 text-red-200 text-xs sm:text-sm">
                  {error}
                </div>
              )}

              {resultado && (
                <div className="mt-4 bg-white text-[#0F172A] rounded-xl p-4 border border-slate-200">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                    <div>
                      <span className="text-xs text-slate-500">Guía</span>
                      <p className="text-base font-extrabold font-mono text-[#0F172A]">
                        {resultado.codigo}
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-[#090D16]">
                      {resultado.estado || 'Registrado'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2.5 text-xs sm:text-sm">
                    <div>
                      <span className="text-slate-500 block text-xs">Ruta</span>
                      <span className="font-semibold text-[#0F172A]">
                        {resultado.origen || 'Juliaca'} → {resultado.destino || 'Destino'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-xs">Última actualización</span>
                      <span className="font-semibold text-[#0F172A]">
                        {resultado.actualizado_en || 'En sistema'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 3 tarjetas rápidas inferiores */}
        <div className="bg-[#F8FAFC] border-b border-slate-200">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 pb-10 relative z-20 grid grid-cols-1 md:grid-cols-3 gap-5">
            <Link
              to="/mi-envio"
              className="bg-white border border-slate-200 rounded-xl p-5 text-center shadow-xs hover:border-[#F59E0B] transition-colors"
            >
              <h2 className="font-display text-sm font-extrabold text-[#0F172A]">Cotiza tu envío</h2>
              <CuadroImagen
                src={IMAGENES.cardCotiza}
                alt="Cotiza tu envío"
                fallbackVariant="light"
                badge="Tarifas"
                className="w-20 h-14 mx-auto my-3 rounded-lg"
              />
              <p className="text-xs text-slate-600">Calcula el costo de tu envío en segundos</p>
            </Link>

            <Link
              to="/mi-envio"
              className="relative bg-white border-2 border-[#F59E0B] rounded-xl p-5 text-center shadow-sm hover:bg-amber-50/20 transition-colors"
            >
              <span className="inline-block bg-[#F59E0B] text-[#090D16] text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full mb-1">
                Más usado
              </span>
              <h2 className="font-display text-sm font-extrabold text-[#0F172A]">Registra tu envío</h2>
              <CuadroImagen
                src={IMAGENES.cardRegistra}
                alt="Registra tu envío"
                fallbackVariant="amber"
                badge="3 Pasos"
                className="w-20 h-14 mx-auto my-2 rounded-lg"
              />
              <p className="text-xs text-slate-600">Registra tu envío en línea sin esperas</p>
            </Link>

            <a
              href="#contacto-footer"
              className="bg-white border border-slate-200 rounded-xl p-5 text-center shadow-xs hover:border-[#F59E0B] transition-colors"
            >
              <h2 className="font-display text-sm font-extrabold text-[#0F172A]">Cobertura y Sedes</h2>
              <CuadroImagen
                src={IMAGENES.cardAgencias}
                alt="Cobertura y Sedes"
                fallbackVariant="light"
                badge="6 Sedes"
                className="w-20 h-14 mx-auto my-3 rounded-lg"
              />
              <p className="text-xs text-slate-600">Conoce nuestras zonas de atención y rutas</p>
            </a>
          </div>
        </div>
      </section>

      {/* Banners horizontales: Emprendedores y Corporativo */}
      <section id="corporativo" className="bg-white py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Banner 1: Emprendedores */}
          <div className="relative rounded-2xl overflow-hidden border border-slate-200 min-h-[220px] grid grid-cols-1 md:grid-cols-12 items-center bg-[#F8FAFC]">
            <div className="md:col-span-7 h-48 md:h-full">
              <CuadroImagen
                src={IMAGENES.bannerEmprendedores}
                alt="Emprendedores Dely Veloz"
                fallbackVariant="dark"
                badge="Emprendedores DVC"
                className="w-full h-full min-h-[200px]"
              />
            </div>
            <div className="md:col-span-5 p-6 sm:p-8 bg-white h-full flex flex-col justify-center">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F172A]">
                ¿Tienes un emprendimiento?
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                Solicita un convenio para coordinar recojos, gestionar tus envíos frecuentes y
                acceder a condiciones comerciales para tu negocio.
              </p>
              <div className="mt-4">
                <Link
                  to="/solicitar-convenio"
                  className="inline-block px-5 py-2.5 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs sm:text-sm font-bold transition-colors"
                >
                  Dely Emprendedor
                </Link>
              </div>
            </div>
          </div>

          {/* Banner 2: Corporativo */}
          <div className="relative rounded-2xl overflow-hidden border border-slate-200 min-h-[220px] grid grid-cols-1 md:grid-cols-12 items-center bg-[#F8FAFC]">
            <div className="md:col-span-7 h-48 md:h-full">
              <CuadroImagen
                src={IMAGENES.bannerCorporativo}
                alt="Soluciones Corporativas Dely Veloz"
                fallbackVariant="amber"
                badge="Soluciones Corporativas"
                className="w-full h-full min-h-[200px]"
              />
            </div>
            <div className="md:col-span-5 p-6 sm:p-8 bg-white h-full flex flex-col justify-center">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F172A]">
                ¿Buscas soluciones logísticas?
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                Atención organizada para empresas con envíos recurrentes, control de estados y
                coordinación continua en ruta.
              </p>
              <div className="mt-4">
                <Link
                  to="/solicitar-convenio"
                  className="inline-block px-5 py-2.5 rounded-md bg-[#F59E0B] hover:bg-amber-400 text-[#090D16] text-xs sm:text-sm font-bold transition-colors"
                >
                  Dely Corporativo
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Franja de respaldo */}
      <section className="relative py-16 bg-[#0F172A] text-white overflow-hidden">
        <CuadroImagen
          src={IMAGENES.bannerMetricas}
          alt="Respaldo Dely Veloz"
          fallbackVariant="dark"
          className="absolute inset-0 w-full h-full opacity-30"
        />
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="font-display text-3xl sm:text-4xl font-extrabold text-[#F59E0B]">24/7</p>
              <p className="text-xs sm:text-sm text-slate-200 mt-1">Registro y rastreo en línea</p>
            </div>
            <div>
              <p className="font-display text-3xl sm:text-4xl font-extrabold text-[#F59E0B]">3 Planes</p>
              <p className="text-xs sm:text-sm text-slate-200 mt-1">
                Personas, Emprendedores y Empresas
              </p>
            </div>
            <div>
              <p className="font-display text-3xl sm:text-4xl font-extrabold text-[#F59E0B]">Rápido</p>
              <p className="text-xs sm:text-sm text-slate-200 mt-1">
                Pre-guía y código de seguimiento
              </p>
            </div>
            <div>
              <p className="font-display text-3xl sm:text-4xl font-extrabold text-[#F59E0B]">Directo</p>
              <p className="text-xs sm:text-sm text-slate-200 mt-1">
                Coordinación en agencia y ruta
              </p>
            </div>
          </div>

          <div className="mt-8">
            <Link
              to="/solicitar-convenio"
              className="inline-block px-6 py-2.5 rounded-md bg-slate-950 hover:bg-slate-800 border border-[#F59E0B]/50 text-white text-xs sm:text-sm font-bold transition-colors"
            >
              Conoce nuestros convenios
            </Link>
          </div>
        </div>
      </section>

      {/* Cuadrícula de servicios */}
      <section id="servicios" className="bg-[#F8FAFC] py-14 border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {SERVICIOS.map((srv) => (
              <div
                key={srv.titulo}
                className="bg-white border border-slate-200 rounded-2xl p-6 flex items-center justify-between gap-5"
              >
                <div className="space-y-2">
                  <h3 className="font-display text-lg font-extrabold text-[#0F172A]">{srv.titulo}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {srv.descripcion}
                  </p>
                  <div className="pt-1">
                    <Link
                      to={srv.to}
                      className="inline-block px-4 py-1.5 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold transition-colors"
                    >
                      Más información
                    </Link>
                  </div>
                </div>

                <CuadroImagen
                  src={srv.imagen}
                  alt={srv.titulo}
                  fallbackVariant="dark"
                  badge={srv.badge}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-full shrink-0 border-4 border-[#F59E0B]/80"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Últimas novedades */}
      <section id="novedades" className="bg-amber-50/35 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-center text-2xl sm:text-3xl font-extrabold text-[#0F172A] mb-9">
            Últimas Novedades
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {NOVEDADES.map((item) => (
              <article
                key={item.titulo}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between shadow-2xs"
              >
                <div>
                  <CuadroImagen
                    src={item.imagen}
                    alt={item.titulo}
                    fallbackVariant={item.fecha === 'Convenios' ? 'amber' : 'dark'}
                    badge={item.fecha}
                    className="w-full h-36"
                  />
                  <div className="p-4">
                    <span className="text-[11px] font-semibold text-amber-700">{item.fecha}</span>
                    <h3 className="font-display text-sm font-extrabold text-[#0F172A] mt-1">
                      {item.titulo}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{item.resumen}</p>
                  </div>
                </div>

                <div className="px-4 pb-4">
                  <Link
                    to={item.to}
                    className="block w-full text-center py-2 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold transition-colors"
                  >
                    Ver más
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
