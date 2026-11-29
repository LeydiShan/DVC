import { useEffect, useState, useCallback } from 'react';
import { Package, PhoneCall, CheckCircle2, AlertCircle, Search, Loader2, MapPin } from 'lucide-react';
import api from '../services/api';
import { ESTADOS_ENCOMIENDA, ESTADO_MAP } from '../utils/constants';
import { useAuth } from '../context/AuthContext';

export default function EncomiendasPage() {
  const { hasPermission } = useAuth();
  const [encomiendas, setEncomiendas] = useState([]);
  const [estadoFiltro, setEstadoFiltro] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (estadoFiltro) params.estado = estadoFiltro;
      const { data } = await api.get('/encomiendas', { params });
      setEncomiendas(data.data || []);
    } finally {
      setLoading(false);
    }
  }, [estadoFiltro]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const registrarLlamadaRapida = async (enc) => {
    setFeedback('');
    try {
      await api.post(`/encomiendas/${enc.id}/llamadas`, {
        numero_marcado: enc.telefono_contacto,
        resultado_llamada: 'no_contesta',
        observacion: 'Llamada registrada desde panel móvil/operativo',
      });
      setFeedback(`Llamada validada para ${enc.codigo_tracking}. Ya puede marcar Visitado N/C si corresponde.`);
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Error al registrar llamada');
    }
  };

  const cambiarEstado = async (enc, nuevo_estado) => {
    setFeedback('');
    try {
      const { data } = await api.patch(`/encomiendas/${enc.id}/estado`, { nuevo_estado });
      setFeedback(data.message);
      await cargar();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'No se pudo cambiar el estado');
    }
  };

  const filtradas = encomiendas.filter((e) => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return true;
    return (
      e.codigo_tracking.toLowerCase().includes(q) ||
      e.destinatario?.nombres_razon_social?.toLowerCase().includes(q) ||
      e.direccion_entrega?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">Gestión de Encomiendas</h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Tracking único, 10 estados operativos, máximo 2 visitas y validación previa de llamada
        </p>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm font-medium">
          {feedback}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Tracking, destinatario o dirección..."
            className="w-full pl-10 pr-3 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-amber-500"
          />
        </div>
        <select
          value={estadoFiltro}
          onChange={(e) => setEstadoFiltro(e.target.value)}
          className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none"
        >
          <option value="">Todos los 10 estados</option>
          {ESTADOS_ENCOMIENDA.map((e) => (
            <option key={e.key} value={e.key}>
              {e.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-amber-500" />
        </div>
      ) : filtradas.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          <Package className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          No hay encomiendas registradas para mostrar.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtradas.map((enc) => {
            const badge = ESTADO_MAP[enc.estado_actual] || ESTADOS_ENCOMIENDA[0];
            return (
              <div key={enc.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-sm font-bold text-slate-900">{enc.codigo_tracking}</p>
                    <p className="text-xs text-slate-500">
                      {enc.convenio?.nombre_comercial || 'Particular'} · Visitas: {enc.intentos_visita}/
                      {enc.max_visitas}
                    </p>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-md border text-xs font-semibold ${badge.color}`}>
                    {badge.label}
                  </span>
                </div>

                <div className="text-xs text-slate-700 space-y-1">
                  <p className="font-semibold">{enc.destinatario?.nombres_razon_social}</p>
                  <p className="flex items-start gap-1 text-slate-500">
                    <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-amber-500" />
                    {enc.direccion_entrega} ({enc.sedeDestino?.nombre})
                  </p>
                  <p className="text-slate-600">
                    Tel: <span className="font-semibold">{enc.telefono_contacto}</span> · COD:{' '}
                    <span className="font-bold text-slate-900">S/ {Number(enc.monto_cobrar_cod).toFixed(2)}</span>
                  </p>
                </div>

                {hasPermission('puede_cambiar_estado_entrega') &&
                  !['entregado', 'devuelto'].includes(enc.estado_actual) && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => registrarLlamadaRapida(enc)}
                        className="flex-1 py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        Llamar
                      </button>
                      <button
                        type="button"
                        onClick={() => cambiarEstado(enc, 'visitado_nc')}
                        className="flex-1 py-2 px-2.5 rounded-xl bg-orange-100 hover:bg-orange-200 text-orange-800 text-xs font-semibold inline-flex items-center justify-center gap-1"
                      >
                        <AlertCircle className="w-3.5 h-3.5" />
                        Visitado N/C
                      </button>
                      <button
                        type="button"
                        onClick={() => cambiarEstado(enc, 'entregado')}
                        className="flex-1 py-2 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Entregar
                      </button>
                    </div>
                  )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
