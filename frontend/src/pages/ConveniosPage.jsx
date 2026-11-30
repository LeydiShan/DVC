import { useEffect, useState, useCallback } from 'react';
import {
  Store,
  Search,
  Plus,
  Edit3,
  Trash2,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Tag,
  MapPin,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { CATEGORIAS_CONVENIO, ROLES } from '../utils/constants';

const CAT_BADGE = Object.fromEntries(CATEGORIAS_CONVENIO.map((c) => [c.key, c]));

export default function ConveniosPage() {
  const { hasPermission, hasRole } = useAuth();
  const puedeGestionar = hasPermission('puede_gestionar_convenios');
  const esRolConvenio = hasRole(ROLES.CONVENIO);

  const [tab, setTab] = useState('lista'); // 'lista' | 'tarifas'
  const [convenios, setConvenios] = useState([]);
  const [sedes, setSedes] = useState([]);
  const [tarifas, setTarifas] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [catFiltro, setCatFiltro] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal CRUD
  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [sunatStatus, setSunatStatus] = useState({ loading: false, msg: '', type: '' });

  const [form, setForm] = useState({
    ruc: '',
    razon_social: '',
    nombre_comercial: '',
    direccion_fiscal: '',
    ubigeo: '',
    telefono: '',
    email: '',
    contacto_nombre: '',
    contacto_telefono: '',
    sede_origen_id: '1',
    categoria: 'C',
    tarifa_base_envio: '7.50',
    porcentaje_comision_agencia: '0.00',
    modalidad_pago: 'contraentrega',
    banco: '',
    numero_cuenta: '',
    cci: '',
    estado: 'activo',
  });

  // Modal editar tarifa preferencial
  const [tarifaForm, setTarifaForm] = useState({
    sede_origen_id: '1',
    sede_destino_id: '1',
    categoria: 'A',
    tipo_servicio: 'normal',
    tarifa_base: '5.50',
    peso_base_kg: '1.00',
    tarifa_kg_adicional: '1.00',
  });
  const [tarifaFeedback, setTarifaFeedback] = useState('');

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cRes, sRes, tRes] = await Promise.all([
        api.get('/convenios'),
        api.get('/sedes'),
        api.get('/tarifas'),
      ]);
      setConvenios(cRes.data.data || []);
      setSedes(sRes.data.data || []);
      setTarifas(tRes.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Error al cargar convenios');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const abrirCrear = () => {
    setEditando(null);
    setForm({
      ruc: '',
      razon_social: '',
      nombre_comercial: '',
      direccion_fiscal: '',
      ubigeo: '211101',
      telefono: '',
      email: '',
      contacto_nombre: '',
      contacto_telefono: '',
      sede_origen_id: sedes[0] ? String(sedes[0].id) : '1',
      categoria: 'C',
      tarifa_base_envio: '7.50',
      porcentaje_comision_agencia: '0.00',
      modalidad_pago: 'contraentrega',
      banco: '',
      numero_cuenta: '',
      cci: '',
      estado: 'activo',
    });
    setSunatStatus({ loading: false, msg: '', type: '' });
    setFormError('');
    setModalOpen(true);
  };

  const abrirEditar = (conv) => {
    setEditando(conv);
    setForm({
      ruc: conv.ruc || '',
      razon_social: conv.razon_social || '',
      nombre_comercial: conv.nombre_comercial || '',
      direccion_fiscal: conv.direccion_fiscal || '',
      ubigeo: conv.ubigeo || '',
      telefono: conv.telefono || '',
      email: conv.email || '',
      contacto_nombre: conv.contacto_nombre || '',
      contacto_telefono: conv.contacto_telefono || '',
      sede_origen_id: String(conv.sede_origen_id || '1'),
      categoria: conv.categoria || 'C',
      tarifa_base_envio: String(conv.tarifa_base_envio ?? '7.50'),
      porcentaje_comision_agencia: String(conv.porcentaje_comision_agencia ?? '0.00'),
      modalidad_pago: conv.modalidad_pago || 'contraentrega',
      banco: conv.banco || '',
      numero_cuenta: conv.numero_cuenta || '',
      cci: conv.cci || '',
      estado: conv.estado || 'activo',
    });
    setSunatStatus({ loading: false, msg: '', type: '' });
    setFormError('');
    setModalOpen(true);
  };

  const buscarRucSunat = async (rucOverride) => {
    const ruc = (rucOverride ?? form.ruc).trim();
    if (!/^\d{11}$/.test(ruc)) {
      setSunatStatus({ loading: false, msg: 'Ingrese un RUC válido de 11 dígitos.', type: 'error' });
      return;
    }

    setSunatStatus({ loading: true, msg: 'Consultando SUNAT...', type: 'info' });
    try {
      const { data } = await api.get(`/consulta/ruc/${ruc}`);
      const d = data.data;
      const sedeMatch = sedes.find((s) => s.ubigeo === d.ubigeo);

      setForm((prev) => ({
        ...prev,
        razon_social: d.nombre_completo_razon_social || prev.razon_social,
        nombre_comercial: prev.nombre_comercial || d.nombre_completo_razon_social || '',
        direccion_fiscal: d.direccion || prev.direccion_fiscal,
        ubigeo: d.ubigeo || prev.ubigeo,
        sede_origen_id: sedeMatch ? String(sedeMatch.id) : prev.sede_origen_id,
      }));

      setSunatStatus({
        loading: false,
        msg: `SUNAT OK (${data.source === 'cache' ? 'Caché' : 'API SUNAT'}): ${d.nombre_completo_razon_social}${d.estado_contribuyente ? ` · ${d.estado_contribuyente}` : ''}`,
        type: 'ok',
      });
    } catch (err) {
      setSunatStatus({
        loading: false,
        msg: err.response?.data?.message || 'No se pudo consultar el RUC en SUNAT.',
        type: 'error',
      });
    }
  };

  const handleRucChange = (val) => {
    const clean = val.replace(/\D/g, '').slice(0, 11);
    setForm((prev) => ({ ...prev, ruc: clean }));
    if (clean.length === 11 && !editando) {
      buscarRucSunat(clean);
    }
  };

  const handleCategoriaChange = (cat) => {
    const defaultTarifa = cat === 'A' ? '5.50' : cat === 'B' ? '6.50' : '7.50';
    setForm((prev) => ({
      ...prev,
      categoria: cat,
      tarifa_base_envio: editando ? prev.tarifa_base_envio : defaultTarifa,
    }));
  };

  const guardarConvenio = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        sede_origen_id: Number(form.sede_origen_id),
        tarifa_base_envio: Number(form.tarifa_base_envio || 0),
        porcentaje_comision_agencia: Number(form.porcentaje_comision_agencia || 0),
      };

      if (editando) {
        await api.put(`/convenios/${editando.id}`, payload);
      } else {
        await api.post('/convenios', payload);
      }
      setModalOpen(false);
      await cargarDatos();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Error al guardar el convenio');
    } finally {
      setSaving(false);
    }
  };

  const aprobarConvenio = async (conv) => {
    try {
      await api.patch(`/convenios/${conv.id}/aprobar`);
      await cargarDatos();
    } catch (err) {
      alert(err.response?.data?.message || 'No se pudo aprobar el convenio');
    }
  };

  const eliminarConvenio = async (conv) => {
    if (!window.confirm(`¿Desactivar o eliminar el convenio "${conv.nombre_comercial}"?`)) return;
    try {
      await api.delete(`/convenios/${conv.id}`);
      await cargarDatos();
    } catch (err) {
      alert(err.response?.data?.message || 'No se pudo eliminar el convenio');
    }
  };

  const guardarTarifaPreferencial = async (e) => {
    e.preventDefault();
    setTarifaFeedback('');
    try {
      const { data } = await api.post('/tarifas', tarifaForm);
      setTarifaFeedback(data.message);
      await cargarDatos();
    } catch (err) {
      setTarifaFeedback(err.response?.data?.message || 'Error al guardar tarifa');
    }
  };

  const pendientesCount = convenios.filter((c) => c.estado === 'pendiente').length;

  const conveniosFiltrados = convenios.filter((c) => {
    const q = busqueda.trim().toLowerCase();
    const matchText =
      !q ||
      c.ruc?.includes(q) ||
      c.nombre_comercial?.toLowerCase().includes(q) ||
      c.razon_social?.toLowerCase().includes(q);
    const matchCat = !catFiltro || c.categoria === catFiltro;
    const matchEstado = !estadoFiltro || c.estado === estadoFiltro;
    return matchText && matchCat && matchEstado;
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Gestión de Convenios
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Empresas y tiendas afiliadas · Búsqueda automática SUNAT por RUC y Categorías A, B, C
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!esRolConvenio && (
            <div className="bg-slate-200/70 p-1 rounded-xl flex text-xs font-semibold">
              <button
                type="button"
                onClick={() => setTab('lista')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  tab === 'lista' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Directorio
              </button>
              <button
                type="button"
                onClick={() => setTab('tarifas')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  tab === 'tarifas' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Tarifas A/B/C
              </button>
            </div>
          )}

          {puedeGestionar && (
            <button
              type="button"
              onClick={abrirCrear}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              Nuevo Convenio
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {tab === 'lista' ? (
        <>
          {pendientesCount > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2.5 text-amber-900 text-xs sm:text-sm">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                <span>
                  Tienes <strong>{pendientesCount}</strong> solicitud(es) de convenio pendientes de aprobación.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setEstadoFiltro(estadoFiltro === 'pendiente' ? '' : 'pendiente')}
                className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs self-start sm:self-auto"
              >
                {estadoFiltro === 'pendiente' ? 'Ver todos' : 'Filtrar pendientes'}
              </button>
            </div>
          )}

          {/* Filtros */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar por RUC, razón social o nombre comercial..."
                className="w-full pl-10 pr-3 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-amber-500"
              />
            </div>
            <select
              value={estadoFiltro}
              onChange={(e) => setEstadoFiltro(e.target.value)}
              className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none focus:border-amber-500"
            >
              <option value="">Todos los estados</option>
              <option value="pendiente">Pendientes de aprobación</option>
              <option value="activo">Activos</option>
              <option value="suspendido">Suspendidos</option>
              <option value="inactivo">Inactivos</option>
            </select>
            <select
              value={catFiltro}
              onChange={(e) => setCatFiltro(e.target.value)}
              className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none focus:border-amber-500"
            >
              <option value="">Todas las categorías (A, B, C)</option>
              {CATEGORIAS_CONVENIO.map((cat) => (
                <option key={cat.key} value={cat.key}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="w-7 h-7 animate-spin text-amber-500" />
            </div>
          ) : conveniosFiltrados.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              <Store className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              No hay convenios registrados que coincidan con la búsqueda.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {conveniosFiltrados.map((c) => {
                const catInfo = CAT_BADGE[c.categoria || 'C'] || CATEGORIAS_CONVENIO[2];
                return (
                  <div
                    key={c.id}
                    className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 truncate">{c.nombre_comercial}</p>
                          <p className="text-xs font-mono text-slate-500">RUC {c.ruc}</p>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${catInfo.badge}`}
                        >
                          Cat. {c.categoria || 'C'}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 line-clamp-2">{c.razon_social}</p>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 pt-1">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-amber-500" />
                          {c.sedeOrigen?.nombre}
                        </span>
                        {c.ubigeo && <span>Ubigeo {c.ubigeo}</span>}
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 rounded-xl p-2 border border-slate-100 text-xs">
                        <div>
                          <p className="text-[10px] text-slate-500">Base</p>
                          <p className="font-bold text-slate-900">S/ {Number(c.tarifa_base_envio).toFixed(2)}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-500">Pago</p>
                          <p className="font-semibold text-slate-700 capitalize">
                            {c.modalidad_pago?.replace('_', ' ')}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-500">Estado</p>
                          <p
                            className={`font-bold capitalize ${
                              c.estado === 'activo'
                                ? 'text-emerald-600'
                                : c.estado === 'pendiente'
                                  ? 'text-amber-600'
                                  : 'text-rose-600'
                            }`}
                          >
                            {c.estado}
                          </p>
                        </div>
                      </div>
                    </div>

                    {puedeGestionar && (
                      <div className="flex gap-2 pt-2 border-t border-slate-100">
                        {c.estado === 'pendiente' && (
                          <button
                            type="button"
                            onClick={() => aprobarConvenio(c)}
                            className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Aprobar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => abrirEditar(c)}
                          className="flex-1 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => eliminarConvenio(c)}
                          className="px-3 py-2 rounded-xl border border-rose-200 hover:bg-rose-50 text-xs font-semibold text-rose-600 inline-flex items-center justify-center"
                          title="Desactivar o eliminar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Tab Tarifas Preferenciales por Categoría (A, B, C) y Sede/Ubigeo */
        <div className="space-y-4">
          {puedeGestionar && (
            <form
              onSubmit={guardarTarifaPreferencial}
              className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
            >
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-amber-500" />
                <h2 className="text-sm font-bold text-slate-900">
                  Configurar Tarifa Preferencial por Categoría y Sede/Ubigeo
                </h2>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                <select
                  value={tarifaForm.categoria}
                  onChange={(e) => setTarifaForm((p) => ({ ...p, categoria: e.target.value }))}
                  className="px-2.5 py-2 text-xs rounded-xl border border-slate-300 bg-white font-semibold"
                >
                  <option value="A">Categoría A</option>
                  <option value="B">Categoría B</option>
                  <option value="C">Categoría C</option>
                  <option value="GENERAL">Público General</option>
                </select>
                <select
                  value={tarifaForm.sede_origen_id}
                  onChange={(e) => setTarifaForm((p) => ({ ...p, sede_origen_id: e.target.value }))}
                  className="px-2.5 py-2 text-xs rounded-xl border border-slate-300 bg-white"
                >
                  {sedes.map((s) => (
                    <option key={s.id} value={s.id}>
                      Orig: {s.codigo}
                    </option>
                  ))}
                </select>
                <select
                  value={tarifaForm.sede_destino_id}
                  onChange={(e) => setTarifaForm((p) => ({ ...p, sede_destino_id: e.target.value }))}
                  className="px-2.5 py-2 text-xs rounded-xl border border-slate-300 bg-white"
                >
                  {sedes.map((s) => (
                    <option key={s.id} value={s.id}>
                      Dest: {s.nombre} ({s.ubigeo})
                    </option>
                  ))}
                </select>
                <select
                  value={tarifaForm.tipo_servicio}
                  onChange={(e) => setTarifaForm((p) => ({ ...p, tipo_servicio: e.target.value }))}
                  className="px-2.5 py-2 text-xs rounded-xl border border-slate-300 bg-white"
                >
                  <option value="normal">Normal</option>
                  <option value="express">Express</option>
                  <option value="programado">Programado</option>
                </select>
                <input
                  type="number"
                  step="0.50"
                  value={tarifaForm.tarifa_base}
                  onChange={(e) => setTarifaForm((p) => ({ ...p, tarifa_base: e.target.value }))}
                  placeholder="Tarifa S/"
                  className="px-2.5 py-2 text-xs rounded-xl border border-slate-300"
                />
                <input
                  type="number"
                  step="0.50"
                  value={tarifaForm.tarifa_kg_adicional}
                  onChange={(e) => setTarifaForm((p) => ({ ...p, tarifa_kg_adicional: e.target.value }))}
                  placeholder="Kg Adic S/"
                  className="px-2.5 py-2 text-xs rounded-xl border border-slate-300"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                >
                  Guardar Tarifa
                </button>
              </div>
              {tarifaFeedback && <p className="text-xs font-semibold text-emerald-700">{tarifaFeedback}</p>}
            </form>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Categoría</th>
                    <th className="px-4 py-3">Origen</th>
                    <th className="px-4 py-3">Destino / Ubigeo</th>
                    <th className="px-4 py-3">Servicio</th>
                    <th className="px-4 py-3">Tarifa Base</th>
                    <th className="px-4 py-3">Kg Adicional</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tarifas.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-bold">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs border ${
                            CAT_BADGE[t.categoria]?.badge || 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {t.categoria}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{t.sedeOrigen?.nombre}</td>
                      <td className="px-4 py-2.5 font-medium text-slate-900">
                        {t.sedeDestino?.nombre}{' '}
                        <span className="text-xs text-slate-400">({t.ubigeo_destino || t.sedeDestino?.ubigeo})</span>
                      </td>
                      <td className="px-4 py-2.5 capitalize text-slate-600">{t.tipo_servicio}</td>
                      <td className="px-4 py-2.5 font-bold text-slate-900">
                        S/ {Number(t.tarifa_base).toFixed(2)}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">
                        +S/ {Number(t.tarifa_kg_adicional).toFixed(2)} / kg (base {t.peso_base_kg} kg)
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal Crear / Editar Convenio */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editando ? 'Editar Convenio' : 'Nuevo Convenio Comercial'}
                </h2>
                <p className="text-xs text-slate-500">
                  Ingrese el RUC de 11 dígitos para consultar automáticamente en SUNAT
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={guardarConvenio} className="p-5 space-y-4 overflow-y-auto">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm">
                  {formError}
                </div>
              )}

              {/* RUC + SUNAT */}
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-3.5 space-y-2">
                <label className="block text-xs font-bold text-slate-700">RUC (11 dígitos) *</label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    required
                    maxLength={11}
                    disabled={Boolean(editando)}
                    value={form.ruc}
                    onChange={(e) => handleRucChange(e.target.value)}
                    placeholder="Ej. 20601234567 (búsqueda automática al completar 11 dígitos)"
                    className="flex-1 px-3.5 py-2 text-sm rounded-xl border border-slate-300 bg-white disabled:bg-slate-100 outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    disabled={sunatStatus.loading}
                    onClick={() => buscarRucSunat()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                  >
                    {sunatStatus.loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Search className="w-4 h-4 text-amber-400" />
                    )}
                    Consultar SUNAT
                  </button>
                </div>

                {sunatStatus.msg && (
                  <p
                    className={`text-xs flex items-center gap-1.5 ${
                      sunatStatus.type === 'ok'
                        ? 'text-emerald-700'
                        : sunatStatus.type === 'error'
                          ? 'text-rose-600'
                          : 'text-slate-600'
                    }`}
                  >
                    {sunatStatus.type === 'ok' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    )}
                    {sunatStatus.msg}
                  </p>
                )}
              </div>

              {/* Categoría A, B, C */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Categoría Comercial (Tarifario Preferencial por Sede/Ubigeo) *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {CATEGORIAS_CONVENIO.map((cat) => {
                    const active = form.categoria === cat.key;
                    return (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() => handleCategoriaChange(cat.key)}
                        className={`p-2.5 rounded-xl border text-left transition ${
                          active
                            ? 'border-amber-500 bg-amber-50 ring-2 ring-amber-500/20'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <p className="text-xs font-bold text-slate-900">Categoría {cat.key}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-tight">{cat.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Razón Social *</label>
                  <input
                    type="text"
                    required
                    value={form.razon_social}
                    onChange={(e) => setForm((p) => ({ ...p, razon_social: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nombre Comercial *</label>
                  <input
                    type="text"
                    required
                    value={form.nombre_comercial}
                    onChange={(e) => setForm((p) => ({ ...p, nombre_comercial: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-amber-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Dirección Fiscal</label>
                  <input
                    type="text"
                    value={form.direccion_fiscal}
                    onChange={(e) => setForm((p) => ({ ...p, direccion_fiscal: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sede Origen *</label>
                  <select
                    required
                    value={form.sede_origen_id}
                    onChange={(e) => setForm((p) => ({ ...p, sede_origen_id: e.target.value }))}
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Ubigeo</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={form.ubigeo}
                    onChange={(e) => setForm((p) => ({ ...p, ubigeo: e.target.value.replace(/\D/g, '') }))}
                    placeholder="211101"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tarifa Base Envío (S/)</label>
                  <input
                    type="number"
                    step="0.50"
                    value={form.tarifa_base_envio}
                    onChange={(e) => setForm((p) => ({ ...p, tarifa_base_envio: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Modalidad de Pago</label>
                  <select
                    value={form.modalidad_pago}
                    onChange={(e) => setForm((p) => ({ ...p, modalidad_pago: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none"
                  >
                    <option value="contraentrega">Contraentrega</option>
                    <option value="prepago">Prepago</option>
                    <option value="credito_semanal">Crédito semanal</option>
                    <option value="mensual">Mensual</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Contacto / Encargado</label>
                  <input
                    type="text"
                    value={form.contacto_nombre}
                    onChange={(e) => setForm((p) => ({ ...p, contacto_nombre: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Teléfono</label>
                  <input
                    type="text"
                    value={form.telefono}
                    onChange={(e) => setForm((p) => ({ ...p, telefono: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 outline-none"
                  />
                </div>
                {editando && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Estado</label>
                    <select
                      value={form.estado}
                      onChange={(e) => setForm((p) => ({ ...p, estado: e.target.value }))}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none"
                    >
                      <option value="pendiente">Pendiente</option>
                      <option value="activo">Activo</option>
                      <option value="suspendido">Suspendido</option>
                      <option value="inactivo">Inactivo</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold flex items-center gap-2"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editando ? 'Guardar Cambios' : 'Registrar Convenio'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
