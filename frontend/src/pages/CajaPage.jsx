import { useEffect, useState } from 'react';
import { Wallet, Loader2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function CajaPage() {
  const { hasPermission } = useAuth();
  const [cajas, setCajas] = useState([]);
  const [pagosConvenios, setPagosConvenios] = useState([]);
  const [liqMotorizados, setLiqMotorizados] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const reqs = [api.get('/liquidaciones/convenios'), api.get('/liquidaciones/motorizados')];
    if (hasPermission('puede_abrir_cerrar_caja')) {
      reqs.push(api.get('/liquidaciones/caja'));
    }

    Promise.allSettled(reqs)
      .then((results) => {
        if (results[0].status === 'fulfilled') setPagosConvenios(results[0].value.data.data || []);
        if (results[1].status === 'fulfilled') setLiqMotorizados(results[1].value.data.data || []);
        if (results[2]?.status === 'fulfilled') setCajas(results[2].value.data.data || []);
      })
      .finally(() => setLoading(false));
  }, [hasPermission]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">Caja y Liquidaciones</h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Arqueo diario de caja, liquidación mixta de motorizados y recibos/pagos a convenios
        </p>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-amber-500" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <Wallet className="w-4 h-4 text-amber-500" />
              Arqueos de Caja ({cajas.length})
            </div>
            <p className="text-xs text-slate-500">
              {cajas.length === 0 ? 'Sin arqueos registrados.' : `Último estado: ${cajas[0]?.estado}`}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
            <p className="font-bold text-slate-900 text-sm">
              Liquidaciones Motorizados ({liqMotorizados.length})
            </p>
            <p className="text-xs text-slate-500">
              {liqMotorizados.length === 0
                ? 'Sin liquidaciones calculadas.'
                : `Última: ${liqMotorizados[0]?.codigo_liquidacion}`}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
            <p className="font-bold text-slate-900 text-sm">
              Recibos / Pagos a Convenios ({pagosConvenios.length})
            </p>
            <p className="text-xs text-slate-500">
              {pagosConvenios.length === 0
                ? 'Sin recibos generados.'
                : `Último recibo: ${pagosConvenios[0]?.numero_recibo}`}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
