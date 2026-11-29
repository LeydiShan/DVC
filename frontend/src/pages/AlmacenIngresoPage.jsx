import { useEffect, useState, useCallback } from 'react';
import {
  PackagePlus,
  CalendarClock,
  Warehouse,
  Search,
  Calculator,
  Copy,
  CheckCircle2,
  Loader2,
  MapPin,
  ArrowRight,
  Bike,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { CATEGORIAS_CONVENIO, ESTADO_MAP, ROLES } from '../utils/constants';

const CAT_BADGE = Object.fromEntries(CATEGORIAS_CONVENIO.map((c) => [c.key, c]));

export default function AlmacenIngresoPage() {
  const { user, hasRole, hasPermission } = useAuth();
  const esRolConvenio = hasRole(ROLES.CONVENIO);
  const puedeAsignar = hasPermission('puede_asignar_motorizado');
  const puedeCambiarEstado = hasPermission('puede_cambiar_estado_entrega');

  const [tab, setTab] = useState('ingreso'); // 'ingreso' | 'agendados' | 'inventario'
  const [convenios, setConvenios] = useState([]);
  const [sedes, setSedes] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [encomiendas, setEncomiendas] = useState([]);
  const [motorizados, setMotorizados] = useState([]);
  const [loading, setLoading] = useState(true);

  // Estado formulario Ingreso Rápido
  const [form, setForm] = useState({
    convenio_id: esRolConvenio && user?.convenio_id ? String(user.convenio_id) : '',
    cliente_destinatario_id: '',
    tipo_documento: 'DNI',
    dni_destinatario: '',
    nombre_destinatario: '',
    telefono_contacto: '',
    sede_origen_id: user?.sede_id ? String(user.sede_id) : '1',
    sede_destino_id: '1',
    tipo_servicio: 'normal',
    peso_kg: '1.0',
    cantidad_paquetes: '1',
    descripcion_contenido: '',
    direccion_entrega: '',
    referencia_entrega: '',
    monto_cobrar_cod: '0.00',
    costo_envio: '7.00',
    quien_paga_envio: 'convenio',
    estado_inicial: 'en_origen',
    fecha_agendada: new Date().toISOString().slice(0, 10),
  });

  const [tarifaDetalle, setTarifaDetalle] = useState(null);
  const [reniecMsg, setReniecMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [ultimoCreado, setUltimoCreado] = useState(null);
  const [copiado, setCopiado] = useState(false);

  // Filtros Agendados / Inventario
  const [sedeInvFiltro, setSedeInvFiltro] = useState('');
  const [fechaAgendadaFiltro, setFechaAgendadaFiltro] = useState('');
  const [asignandoMot, setAsignandoMot] = useState({});

  const cargarTodo = useCallback(async () => {
    setLoading(true);
    try {
      const reqs = [
        api.get('/convenios'),
        api.get('/sedes'),
        api.get('/clientes'),
        api.get('/encomiendas'),
      ];
      if (!esRolConvenio) {
        reqs.push(api.get('/usuarios/motorizados'));
      }
      const results = await Promise.allSettled(reqs);
      if (results[0].status === 'fulfilled') setConvenios(results[0].value.data.data || []);
      if (results[1].status === 'fulfilled') setSedes(results[1].value.data.data || []);
      if (results[2].status === 'fulfilled') setClientes(results[2].value.data.data || []);
      if (results[3].status === 'fulfilled') setEncomiendas(results[3].value.data.data || []);
      if (results[4]?.status === 'fulfilled') setMotorizados(results[4].value.data.data || []);
    } finally {
      setLoading(false);
    }
  }, [esRolConvenio]);

  useEffect(() => {
    cargarTodo();
  }, [cargarTodo]);

  // Cálculo automático de tarifa según Sede (Juliaca, Azángaro, Lampa), Peso y Categoría del Convenio
  useEffect(() => {
    if (!form.sede_origen_id || !form.sede_destino_id) return;
    let active = true;

    api
      .get('/tarifas/calcular', {
        params: {
          sede_origen_id: form.sede_origen_id,
          sede_destino_id: form.sede_destino_id,
          convenio_id: form.convenio_id || undefined,
          peso_kg: form.peso_kg || 1,
          tipo_servicio: form.tipo_servicio || 'normal',
        },
      })
      .then(({ data }) => {
        if (!active) return;
        setTarifaDetalle(data.data);
        setForm((prev) => ({
          ...prev,
          costo_envio: String(data.data.costo_envio_calculado.toFixed(2)),
        }));
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [form.sede_origen_id, form.sede_destino_id, form.convenio_id, form.peso_kg, form.tipo_servicio]);

  const convenioSeleccionado = convenios.find((c) => String(c.id) === String(form.convenio_id));

  const seleccionarClienteExistente = (cliId) => {
    const cli = clientes.find((c) => String(c.id) === String(cliId));
    if (!cli) {
      setForm((p) => ({ ...p, cliente_destinatario_id: '' }));
      return;
    }
    setForm((p) => ({
      ...p,
      cliente_destinatario_id: String(cli.id),
      tipo_documento: cli.tipo_documento || 'DNI',
      dni_destinatario: cli.numero_documento || '',
      nombre_destinatario: cli.nombres_razon_social || '',
      telefono_contacto: cli.telefono || p.telefono_contacto,
      direccion_entrega: cli.direccion_principal || p.direccion_entrega,
      referencia_entrega: cli.referencia || p.referencia_entrega,
      sede_destino_id: cli.sede_destino_id ? String(cli.sede_destino_id) : p.sede_destino_id,
    }));
    setReniecMsg(`Cliente seleccionado del directorio: ${cli.nombres_razon_social}`);
  };

  const buscarDniDestinatario = async () => {
    const dni = form.dni_destinatario.trim();
    if (!/^\d{8}$/.test(dni)) {
      setReniecMsg('Ingrese un DNI válido de 8 dígitos.');
      return;
    }

    // Primero buscar si ya está en directorio local
    const localMatch = clientes.find((c) => c.numero_documento === dni);
    if (localMatch) {
      seleccionarClienteExistente(localMatch.id);
      return;
    }

    setReniecMsg('Consultando RENIEC...');
    try {
      const { data } = await api.get(`/consulta/dni/${dni}`);
      setForm((p) => ({
        ...p,
        cliente_destinatario_id: '',
        nombre_destinatario: data.data?.nombre_completo_razon_social || p.nombre_destinatario,
        direccion_entrega: data.data?.direccion || p.direccion_entrega,
      }));
      setReniecMsg(`RENIEC (${data.source === 'cache' ? 'Caché' : 'API'}): ${data.data?.nombre_completo_razon_social}`);
    } catch (err) {
      setReniecMsg(err.response?.data?.message || 'No encontrado en RENIEC');
    }
  };

  const registrarPaquete = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const sedeDest = sedes.find((s) => String(s.id) === String(form.sede_destino_id));
      const payload = {
        convenio_id: form.convenio_id ? Number(form.convenio_id) : null,
        cliente_destinatario_id: form.cliente_destinatario_id
          ? Number(form.cliente_destinatario_id)
          : undefined,
        destinatario: form.cliente_destinatario_id
          ? undefined
          : {
              tipo_documento: form.tipo_documento,
              numero_documento: form.dni_destinatario,
              nombres_razon_social: form.nombre_destinatario,
              telefono: form.telefono_contacto,
            },
        sede_origen_id: Number(form.sede_origen_id),
        sede_destino_id: Number(form.sede_destino_id),
        estado_inicial: form.estado_inicial,
        descripcion_contenido: form.descripcion_contenido,
        peso_kg: Number(form.peso_kg || 1),
        cantidad_paquetes: Number(form.cantidad_paquetes || 1),
        direccion_entrega: form.direccion_entrega,
        referencia_entrega: form.referencia_entrega,
        ubigeo_entrega: sedeDest?.ubigeo || null,
        telefono_contacto: form.telefono_contacto,
        monto_cobrar_cod: Number(form.monto_cobrar_cod || 0),
        costo_envio: Number(form.costo_envio || 0),
        quien_paga_envio: form.quien_paga_envio,
        fecha_agendada: form.estado_inicial === 'agendado' ? form.fecha_agendada : null,
      };

      const { data } = await api.post('/encomiendas', payload);
      setUltimoCreado(data.data);
      setCopiado(false);
      setForm((p) => ({
        ...p,
        cliente_destinatario_id: '',
        dni_destinatario: '',
        nombre_destinatario: '',
        telefono_contacto: '',
        descripcion_contenido: '',
        direccion_entrega: '',
        referencia_entrega: '',
        monto_cobrar_cod: '0.00',
      }));
      setReniecMsg('');
      await cargarTodo();
    } catch (err) {
      setFormError(err.response?.data?.message || 'No se pudo registrar el ingreso de paquetería');
    } finally {
      setSubmitting(false);
    }
  };

  const copiarTracking = (codigo) => {
    navigator.clipboard?.writeText(codigo);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  const asignarMotorizadoAgendado = async (encomiendaId) => {
    const motId = asignandoMot[encomiendaId];
    if (!motId) return;
    try {
      await api.patch(`/encomiendas/${encomiendaId}/asignar-motorizado`, {
        motorizado_id: Number(motId),
        estado_nuevo: 'en_ruta',
      });
      await cargarTodo();
    } catch (err) {
      alert(err.response?.data?.message || 'Error asignando motorizado');
    }
  };

  const avanzarEstadoInventario = async (encomiendaId, nuevo_estado) => {
    try {
      await api.patch(`/encomiendas/${encomiendaId}/estado`, {
        nuevo_estado,
        comentario: `Movimiento desde Inventario por Sede -> ${nuevo_estado}`,
      });
      await cargarTodo();
    } catch (err) {
      alert(err.response?.data?.message || 'Error actualizando estado');
    }
  };

  // Datos filtrados para Pedidos Agendados
  const pedidosAgendados = encomiendas.filter((e) => {
    const esAgendado = e.estado_actual === 'agendado';
    const matchFecha = !fechaAgendadaFiltro || e.fecha_agendada === fechaAgendadaFiltro;
    const matchSede = !sedeInvFiltro || String(e.sede_destino_id) === String(sedeInvFiltro);
    return esAgendado && matchFecha && matchSede;
  });

  // Datos para Inventario por Sede (paquetes en custodia operativa)
  const ESTADOS_INVENTARIO = ['en_origen', 'en_camino', 'en_almacen', 'agendado'];
  const inventarioPorSede = sedes.map((sede) => {
    const items = encomiendas.filter(
      (e) =>
        ESTADOS_INVENTARIO.includes(e.estado_actual) &&
        ((e.estado_actual === 'en_origen' && e.sede_origen_id === sede.id) ||
          (e.estado_actual !== 'en_origen' && e.sede_destino_id === sede.id))
    );
    return {
      sede,
      items,
      origenCount: items.filter((i) => i.estado_actual === 'en_origen').length,
      caminoCount: items.filter((i) => i.estado_actual === 'en_camino').length,
      almacenCount: items.filter((i) => i.estado_actual === 'en_almacen').length,
      agendadoCount: items.filter((i) => i.estado_actual === 'agendado').length,
    };
  });

  const inventarioListaFiltrada = encomiendas.filter(
    (e) =>
      ESTADOS_INVENTARIO.includes(e.estado_actual) &&
      (!sedeInvFiltro ||
        String(e.sede_destino_id) === String(sedeInvFiltro) ||
        String(e.sede_origen_id) === String(sedeInvFiltro))
  );

  return (
    <div className="space-y-5">
      {/* Header y Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Ingreso de Paquetería e Inventario
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Recepción rápida con tarifa automática por Convenio/Sede, Pedidos Agendados e Inventario
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-slate-200/70 p-1 rounded-xl self-start">
          <button
            type="button"
            onClick={() => setTab('ingreso')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition ${
              tab === 'ingreso' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <PackagePlus className="w-4 h-4 text-amber-500" />
            Ingreso Rápido
          </button>
          <button
            type="button"
            onClick={() => setTab('agendados')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition ${
              tab === 'agendados' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <CalendarClock className="w-4 h-4 text-amber-500" />
            Pedidos Agendados ({encomiendas.filter((e) => e.estado_actual === 'agendado').length})
          </button>
          <button
            type="button"
            onClick={() => setTab('inventario')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition ${
              tab === 'inventario' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Warehouse className="w-4 h-4 text-amber-500" />
            Inventario por Sede
          </button>
        </div>
      </div>

      {/* TAB 1: INGRESO RÁPIDO */}
      {tab === 'ingreso' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={registrarPaquete}
            className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4 shadow-sm"
          >
            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm">
                {formError}
              </div>
            )}

            {/* Convenio asociado */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Convenio Remitente
                </label>
                <select
                  disabled={esRolConvenio}
                  value={form.convenio_id}
                  onChange={(e) => {
                    const conv = convenios.find((c) => String(c.id) === e.target.value);
                    setForm((p) => ({
                      ...p,
                      convenio_id: e.target.value,
                      sede_origen_id: conv?.sede_origen_id ? String(conv.sede_origen_id) : p.sede_origen_id,
                      quien_paga_envio: e.target.value ? 'convenio' : 'remitente',
                    }));
                  }}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white disabled:bg-slate-100 outline-none focus:border-amber-500"
                >
                  <option value="">Envío Particular (Sin convenio)</option>
                  {convenios.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre_comercial} · Cat. {c.categoria}
                    </option>
                  ))}
                </select>
                {convenioSeleccionado && (
                  <span
                    className={`inline-block mt-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                      CAT_BADGE[convenioSeleccionado.categoria || 'C']?.badge
                    }`}
                  >
                    Categoría {convenioSeleccionado.categoria} · RUC {convenioSeleccionado.ruc}
                  </span>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Cliente Destinatario (Directorio rápido)
                </label>
                <select
                  value={form.cliente_destinatario_id}
                  onChange={(e) => seleccionarClienteExistente(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none focus:border-amber-500"
                >
                  <option value="">-- Nuevo / Buscar por DNI abajo --</option>
                  {clientes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.numero_documento} - {c.nombres_razon_social}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Destinatario + RENIEC */}
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-3.5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-4 flex gap-1.5">
                  <input
                    type="text"
                    required
                    maxLength={15}
                    value={form.dni_destinatario}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        cliente_destinatario_id: '',
                        dni_destinatario: e.target.value.replace(/\D/g, ''),
                      }))
                    }
                    placeholder="DNI destinatario"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={buscarDniDestinatario}
                    className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold shrink-0"
                    title="Buscar en directorio o RENIEC"
                  >
                    <Search className="w-4 h-4 text-amber-400" />
                  </button>
                </div>
                <div className="sm:col-span-5">
                  <input
                    type="text"
                    required
                    value={form.nombre_destinatario}
                    onChange={(e) => setForm((p) => ({ ...p, nombre_destinatario: e.target.value }))}
                    placeholder="Nombre completo destinatario *"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none focus:border-amber-500"
                  />
                </div>
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    required
                    value={form.telefono_contacto}
                    onChange={(e) => setForm((p) => ({ ...p, telefono_contacto: e.target.value }))}
                    placeholder="Celular *"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none focus:border-amber-500"
                  />
                </div>
              </div>
              {reniecMsg && <p className="text-xs font-medium text-emerald-700">{reniecMsg}</p>}
            </div>

            {/* Ruta y Paquete */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Sede Origen *</label>
                <select
                  value={form.sede_origen_id}
                  onChange={(e) => setForm((p) => ({ ...p, sede_origen_id: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none"
                >
                  {sedes.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Sede Destino *</label>
                <select
                  value={form.sede_destino_id}
                  onChange={(e) => setForm((p) => ({ ...p, sede_destino_id: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none"
                >
                  {sedes.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nombre} ({s.ubigeo})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Servicio</label>
                <select
                  value={form.tipo_servicio}
                  onChange={(e) => setForm((p) => ({ ...p, tipo_servicio: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none"
                >
                  <option value="normal">Normal</option>
                  <option value="express">Express (+25%)</option>
                  <option value="programado">Programado</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Peso (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={form.peso_kg}
                  onChange={(e) => setForm((p) => ({ ...p, peso_kg: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Dirección de Entrega *</label>
                <input
                  type="text"
                  required
                  value={form.direccion_entrega}
                  onChange={(e) => setForm((p) => ({ ...p, direccion_entrega: e.target.value }))}
                  placeholder="Jr./Av., número, urbanización"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Contenido del Paquete *</label>
                <input
                  type="text"
                  required
                  value={form.descripcion_contenido}
                  onChange={(e) => setForm((p) => ({ ...p, descripcion_contenido: e.target.value }))}
                  placeholder="Ej. Caja calzado talla 40"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Cobro COD (S/)</label>
                <input
                  type="number"
                  step="0.10"
                  min="0"
                  value={form.monto_cobrar_cod}
                  onChange={(e) => setForm((p) => ({ ...p, monto_cobrar_cod: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Costo Envío (S/)</label>
                <input
                  type="number"
                  step="0.10"
                  min="0"
                  value={form.costo_envio}
                  onChange={(e) => setForm((p) => ({ ...p, costo_envio: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-amber-400 bg-amber-50/40 font-bold outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Estado Inicial</label>
                <select
                  value={form.estado_inicial}
                  onChange={(e) => setForm((p) => ({ ...p, estado_inicial: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none"
                >
                  <option value="en_origen">En Origen</option>
                  <option value="en_almacen">En Almacén</option>
                  <option value="agendado">Agendado</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {form.estado_inicial === 'agendado' ? 'Fecha Agendada' : 'Quien Paga Envío'}
                </label>
                {form.estado_inicial === 'agendado' ? (
                  <input
                    type="date"
                    value={form.fecha_agendada}
                    onChange={(e) => setForm((p) => ({ ...p, fecha_agendada: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 outline-none"
                  />
                ) : (
                  <select
                    value={form.quien_paga_envio}
                    onChange={(e) => setForm((p) => ({ ...p, quien_paga_envio: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none"
                  >
                    <option value="convenio">Convenio</option>
                    <option value="destinatario">Destinatario</option>
                    <option value="remitente">Remitente</option>
                  </select>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm shadow-sm transition flex items-center justify-center gap-2"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <PackagePlus className="w-4 h-4" />}
              Registrar Ingreso y Generar Tracking
            </button>
          </form>

          {/* Panel lateral: Tarifa Calculada + Último Tracking Generado */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-slate-900 text-white rounded-2xl p-5 space-y-3 shadow-sm">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                <Calculator className="w-4 h-4" />
                Cálculo Automático de Tarifa
              </div>
              {tarifaDetalle ? (
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-slate-300">
                    <span>Categoría aplicada:</span>
                    <span className="font-bold text-amber-300">{tarifaDetalle.categoria_aplicada}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Ubigeo destino:</span>
                    <span className="font-mono">{tarifaDetalle.ubigeo_destino || '—'}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Tarifa base ({tarifaDetalle.peso_base_kg} kg):</span>
                    <span>S/ {Number(tarifaDetalle.tarifa_base).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Adicional ({tarifaDetalle.exceso_kg} kg):</span>
                    <span>S/ {Number(tarifaDetalle.monto_adicional).toFixed(2)}</span>
                  </div>
                  <div className="pt-2 border-t border-slate-700 flex justify-between items-baseline">
                    <span className="text-sm font-semibold">Total Envío:</span>
                    <span className="text-2xl font-black text-amber-400">
                      S/ {Number(tarifaDetalle.costo_envio_calculado).toFixed(2)}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400">Seleccione sedes y peso para calcular la tarifa.</p>
              )}
            </div>

            {ultimoCreado && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  Tracking Generado
                </div>
                <div className="bg-white rounded-xl border border-emerald-200 p-3 flex items-center justify-between gap-2">
                  <span className="font-mono text-base font-black text-slate-900">
                    {ultimoCreado.codigo_tracking}
                  </span>
                  <button
                    type="button"
                    onClick={() => copiarTracking(ultimoCreado.codigo_tracking)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copiado ? 'Copiado' : 'Copiar'}
                  </button>
                </div>
                <p className="text-xs text-emerald-900">
                  Destino: <span className="font-semibold">{ultimoCreado.sedeDestino?.nombre}</span> · Estado:{' '}
                  <span className="font-semibold">{ultimoCreado.estado_actual}</span>
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PEDIDOS AGENDADOS */}
      {tab === 'agendados' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col sm:flex-row gap-3">
            <input
              type="date"
              value={fechaAgendadaFiltro}
              onChange={(e) => setFechaAgendadaFiltro(e.target.value)}
              className="px-3 py-2 text-sm rounded-xl border border-slate-300 outline-none"
            />
            <select
              value={sedeInvFiltro}
              onChange={(e) => setSedeInvFiltro(e.target.value)}
              className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none"
            >
              <option value="">Todas las sedes destino</option>
              {sedes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </select>
            {fechaAgendadaFiltro && (
              <button
                type="button"
                onClick={() => setFechaAgendadaFiltro('')}
                className="text-xs font-semibold text-amber-700 px-3"
              >
                Ver todas las fechas
              </button>
            )}
          </div>

          {loading ? (
            <div className="py-10 flex justify-center">
              <Loader2 className="w-7 h-7 animate-spin text-amber-500" />
            </div>
          ) : pedidosAgendados.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              No hay pedidos agendados para los filtros seleccionados.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pedidosAgendados.map((enc) => (
                <div key={enc.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-mono text-sm font-bold text-slate-900">{enc.codigo_tracking}</p>
                      <p className="text-xs text-amber-700 font-semibold">
                        Fecha agendada: {enc.fecha_agendada || 'Por confirmar'} · Visitas: {enc.intentos_visita}/
                        {enc.max_visitas}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-xs font-bold">
                      Agendado
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 space-y-1">
                    <p className="font-semibold text-slate-800">{enc.destinatario?.nombres_razon_social}</p>
                    <p>
                      {enc.direccion_entrega} · <span className="font-medium">{enc.sedeDestino?.nombre}</span>
                    </p>
                    <p>
                      Convenio: {enc.convenio?.nombre_comercial || 'Particular'} · COD: S/{' '}
                      {Number(enc.monto_cobrar_cod).toFixed(2)}
                    </p>
                  </div>

                  {puedeAsignar && (
                    <div className="flex gap-2 pt-2 border-t border-slate-100">
                      <select
                        value={asignandoMot[enc.id] || ''}
                        onChange={(e) => setAsignandoMot((p) => ({ ...p, [enc.id]: e.target.value }))}
                        className="flex-1 px-2.5 py-2 text-xs rounded-xl border border-slate-300 bg-white"
                      >
                        <option value="">Asignar motorizado...</option>
                        {motorizados.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.usuario?.nombres} {m.usuario?.apellidos} ({m.sede?.codigo})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => asignarMotorizadoAgendado(enc.id)}
                        className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1"
                      >
                        <Bike className="w-3.5 h-3.5 text-amber-400" />
                        Despachar
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: INVENTARIO POR SEDE */}
      {tab === 'inventario' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {inventarioPorSede.map((bloque) => {
              const selected = String(sedeInvFiltro) === String(bloque.sede.id);
              return (
                <button
                  key={bloque.sede.id}
                  type="button"
                  onClick={() => setSedeInvFiltro(selected ? '' : String(bloque.sede.id))}
                  className={`text-left rounded-2xl border p-4 transition ${
                    selected
                      ? 'border-amber-500 bg-amber-50/40 ring-2 ring-amber-500/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center gap-1.5 font-bold text-sm text-slate-900">
                      <MapPin className="w-4 h-4 text-amber-500" />
                      {bloque.sede.nombre}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-900 text-white">
                      {bloque.items.length} bultos
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 text-center text-[11px] bg-slate-50 rounded-xl p-2">
                    <div>
                      <p className="text-slate-500">Origen</p>
                      <p className="font-bold text-slate-800">{bloque.origenCount}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Camino</p>
                      <p className="font-bold text-sky-700">{bloque.caminoCount}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Almacén</p>
                      <p className="font-bold text-indigo-700">{bloque.almacenCount}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Agend.</p>
                      <p className="font-bold text-amber-700">{bloque.agendadoCount}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                Detalle de Paquetes en Custodia ({inventarioListaFiltrada.length})
              </h2>
              {sedeInvFiltro && (
                <button
                  type="button"
                  onClick={() => setSedeInvFiltro('')}
                  className="text-xs font-semibold text-amber-700 hover:underline"
                >
                  Mostrar todas las sedes
                </button>
              )}
            </div>
            <div className="divide-y divide-slate-100">
              {inventarioListaFiltrada.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">
                  No hay paquetes en inventario para esta sede.
                </p>
              ) : (
                inventarioListaFiltrada.map((enc) => {
                  const badge = ESTADO_MAP[enc.estado_actual];
                  return (
                    <div
                      key={enc.id}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-slate-900">
                            {enc.codigo_tracking}
                          </span>
                          <span className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${badge?.color}`}>
                            {badge?.label}
                          </span>
                          <span className="text-xs text-slate-500">
                            {enc.sedeOrigen?.codigo} <ArrowRight className="w-3 h-3 inline" />{' '}
                            {enc.sedeDestino?.codigo}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">
                          {enc.descripcion_contenido} · {enc.destinatario?.nombres_razon_social}
                        </p>
                      </div>

                      {puedeCambiarEstado && (
                        <div className="flex flex-wrap gap-1.5 shrink-0">
                          {enc.estado_actual === 'en_origen' && (
                            <button
                              type="button"
                              onClick={() => avanzarEstadoInventario(enc.id, 'en_camino')}
                              className="px-2.5 py-1.5 rounded-lg bg-sky-100 text-sky-800 text-xs font-semibold"
                            >
                              Enviar a Sede
                            </button>
                          )}
                          {['en_origen', 'en_camino'].includes(enc.estado_actual) && (
                            <button
                              type="button"
                              onClick={() => avanzarEstadoInventario(enc.id, 'en_almacen')}
                              className="px-2.5 py-1.5 rounded-lg bg-indigo-100 text-indigo-800 text-xs font-semibold"
                            >
                              Recibir en Almacén
                            </button>
                          )}
                          {enc.estado_actual === 'en_almacen' && (
                            <button
                              type="button"
                              onClick={() => avanzarEstadoInventario(enc.id, 'agendado')}
                              className="px-2.5 py-1.5 rounded-lg bg-amber-100 text-amber-800 text-xs font-semibold"
                            >
                              Pasar a Agendado
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
