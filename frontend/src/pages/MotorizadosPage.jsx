import { useEffect, useState } from 'react';
import { Bike, Loader2 } from 'lucide-react';
import api from '../services/api';

export default function MotorizadosPage() {
  const [motorizados, setMotorizados] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/usuarios/motorizados')
      .then(({ data }) => setMotorizados(data.data || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">Flota de Motorizados</h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Contratos mixtos: Sueldo Fijo (100% empresa) vs Comisionistas (70% motorizado / 30% empresa)
        </p>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-amber-500" />
        </div>
      ) : motorizados.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          <Bike className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          No hay motorizados registrados. Cree uno desde el módulo Usuarios y Permisos.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {motorizados.map((m) => (
            <div key={m.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-bold text-slate-900">
                    {m.usuario?.nombres} {m.usuario?.apellidos}
                  </p>
                  <p className="text-xs text-slate-500">
                    DNI {m.usuario?.dni} · {m.placa_vehiculo || 'Sin placa'} ({m.tipo_vehiculo})
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800">
                  {m.tipo_contrato === 'sueldo_fijo' ? 'Sueldo Fijo (100% Emp.)' : 'Comisión 70/30'}
                </span>
              </div>
              <p className="text-xs text-slate-600">Sede asignada: {m.sede?.nombre}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
