import { useEffect, useState, useCallback } from 'react';
import {
  Package,
  CheckCircle2,
  Clock,
  Banknote,
  Store,
  Bike,
  MapPin,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ESTADOS_ENCOMIENDA, ESTADO_MAP } from '../utils/constants';

export default function DashboardPage() {
  const { user } = useAuth();
  const [resumen, setResumen] = useState(null);
  const [sedeFiltro, setSedeFiltro] = useState('');
  const [ciudadTab, setCiudadTab] = useState('Todas');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const cargarDashboard = useCallback(async () => {
    try {
      setError('');
      const params = sedeFiltro ? { sede_id: sedeFiltro } : {};
      const { data } = await api.get('/dashboard/resumen', { params });
      setResumen(data);
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudieron cargar las métricas en tiempo real');
    } finally {
      setLoading(false);
    }
  }, [sedeFiltro]);

  useEffect(() => {
    cargarDashboard();
    const timer = setInterval(cargarDashboard, 30000);
    return () => clearInterval(timer);
  }, [cargarDashboard]);

  const kpis = resumen?.data?.kpis || {};
  const estados = resumen?.data?.estados || {};
  const metricasSedes = resumen?.data?.metricas_por_sede || [];
  const recientes = resumen?.data?.recientes || [];

  const sedesFiltradas = metricasSedes.filter((item) => {
    if (ciudadTab === 'Todas') return true;
    return item.sede.ciudad === ciudadTab;
  });

  const totalEstados = Object.values(estados).reduce((acc, v) => acc + Number(v || 0), 0) || 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Panel Operativo en Tiempo Real
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Hola, <span className="font-semibold text-slate-700">{user?.nombres}</span> · Monitoreo por sede
            (Juliaca Sectores 1-4, Azángaro y Lampa)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sedeFiltro}
            onChange={(e) => setSedeFiltro(e.target.value)}
            className="text-xs sm:text-sm px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 font-medium outline-none focus:border-amber-500"
          >
            <option value="">Todas las sedes</option>
            {metricasSedes.map((m) => (
              <option key={m.sede.id} value={m.sede.id}>
                {m.sede.nombre} ({m.sede.ubigeo})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={cargarDashboard}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KpiCard
          title="Encomiendas Totales"
          value={kpis.total_encomiendas ?? 0}
          subtitle={`${kpis.registradas_hoy ?? 0} registradas hoy`}
          icon={Package}
          accent="bg-blue-50 text-blue-600"
        />
        <KpiCard
          title="Entregadas Hoy"
          value={kpis.entregadas_hoy ?? 0}
          subtitle="Con evidencia de entrega"
          icon={CheckCircle2}
          accent="bg-emerald-50 text-emerald-600"
        />
        <KpiCard
          title="Recaudo COD Hoy"
          value={`S/ ${Number(kpis.recaudo_cod_hoy || 0).toFixed(2)}`}
          subtitle={`${kpis.cajas_abiertas ?? 0} cajas abiertas`}
          icon={Banknote}
          accent="bg-amber-50 text-amber-600"
        />
        <KpiCard
          title="Flota y Convenios"
          value={`${kpis.motorizados_activos ?? 0} / ${kpis.convenios_activos ?? 0}`}
          subtitle="Motorizados / Convenios"
          icon={Bike}
          accent="bg-violet-50 text-violet-600"
        />
      </div>

      {/* Métricas por Sede: Juliaca (1-4), Azángaro y Lampa */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Métricas en Tiempo Real por Sede y Sector
            </h2>
            <p className="text-xs text-slate-500">
              Juliaca Sede Principal (Sectores 1-4 por Ubigeo 211101), Azángaro (210201) y Lampa (210701)
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl self-start">
            {['Todas', 'Juliaca', 'Azángaro', 'Lampa'].map((ciudad) => (
              <button
                key={ciudad}
                type="button"
                onClick={() => setCiudadTab(ciudad)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  ciudadTab === ciudad ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {ciudad}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {sedesFiltradas.map((item) => {
            const seleccionada = String(sedeFiltro) === String(item.sede.id);
            return (
              <button
                key={item.sede.id}
                type="button"
                onClick={() => setSedeFiltro(seleccionada ? '' : String(item.sede.id))}
                className={`text-left rounded-2xl border p-4 transition-all ${
                  seleccionada
                    ? 'border-amber-500 bg-amber-50/40 ring-2 ring-amber-500/20'
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-amber-500 shrink-0" />
                      <span className="font-bold text-sm text-slate-900">{item.sede.nombre}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Código: {item.sede.codigo} · Ubigeo {item.sede.ubigeo}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-900 text-white">
                    {item.total_encomiendas} envíos
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2 text-center bg-white rounded-xl p-2.5 border border-slate-100">
                  <div>
                    <p className="text-[10px] text-slate-500 font-medium">Proceso</p>
                    <p className="text-sm font-bold text-blue-600">{item.en_proceso}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 font-medium">Entreg.</p>
                    <p className="text-sm font-bold text-emerald-600">{item.entregados}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 font-medium">Visit. N/C</p>
                    <p className="text-sm font-bold text-orange-600">{item.visitado_nc}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 font-medium">Devueltos</p>
                    <p className="text-sm font-bold text-rose-600">{item.devueltos}</p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Bike className="w-3.5 h-3.5 text-slate-400" />
                    {item.motorizados_activos} motorizados
                  </span>
                  <span className="font-semibold text-slate-800">
                    COD: S/ {Number(item.total_cod || 0).toFixed(2)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 10 Estados Operativos + Envíos Recientes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">10 Estados Operativos</h2>
            <Clock className="w-4 h-4 text-slate-400" />
          </div>
          <div className="space-y-2.5">
            {ESTADOS_ENCOMIENDA.map((est) => {
              const count = Number(estados[est.key] || 0);
              const pct = Math.round((count / totalEstados) * 100);
              return (
                <div key={est.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className={`px-2 py-0.5 rounded-md border font-semibold ${est.color}`}>
                      {est.label}
                    </span>
                    <span className="font-bold text-slate-700">
                      {count} <span className="text-slate-400 font-normal">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-slate-800 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Últimas Encomiendas</h2>
            <span className="text-xs text-slate-400">
              {resumen?.actualizado_en
                ? `Act: ${new Date(resumen.actualizado_en).toLocaleTimeString('es-PE')}`
                : ''}
            </span>
          </div>

          {recientes.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Aún no hay encomiendas registradas para los filtros actuales.
            </div>
          ) : (
            <div className="space-y-2.5">
              {recientes.map((enc) => {
                const badge = ESTADO_MAP[enc.estado_actual] || ESTADOS_ENCOMIENDA[0];
                return (
                  <div
                    key={enc.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl border border-slate-100 bg-slate-50/70"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-slate-900">
                          {enc.codigo_tracking}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${badge.color}`}>
                          {badge.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1 truncate">
                        {enc.destinatario?.nombres_razon_social} · {enc.sedeDestino?.nombre}
                      </p>
                    </div>
                    <div className="flex sm:flex-col items-center sm:items-end justify-between text-xs shrink-0">
                      <span className="font-bold text-slate-900">
                        COD S/ {Number(enc.monto_cobrar_cod || 0).toFixed(2)}
                      </span>
                      <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                        <Store className="w-3 h-3" />
                        {enc.convenio?.nombre_comercial || 'Particular'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function KpiCard({ title, value, subtitle, icon: Icon, accent }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500 truncate">{title}</p>
        <p className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1 truncate">{value}</p>
        <p className="text-[11px] text-slate-400 mt-1 truncate">{subtitle}</p>
      </div>
      <div className={`p-2.5 rounded-xl shrink-0 ${accent}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
  );
}
