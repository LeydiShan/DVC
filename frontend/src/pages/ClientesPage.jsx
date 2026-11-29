import { useEffect, useState, useCallback } from 'react';
import {
  Contact2,
  Search,
  Plus,
  Edit3,
  Trash2,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Phone,
  MapPin,
} from 'lucide-react';
import api from '../services/api';

export default function ClientesPage() {
  const [clientes, setClientes] = useState([]);
  const [sedes, setSedes] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [sedeFiltro, setSedeFiltro] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [reniecStatus, setReniecStatus] = useState({ loading: false, msg: '', type: '' });

  const [form, setForm] = useState({
    tipo_documento: 'DNI',
    numero_documento: '',
    nombres_razon_social: '',
    telefono: '',
    telefono_alternativo: '',
    email: '',
    direccion_principal: '',
    referencia: '',
    ubigeo: '211101',
    sede_destino_id: '1',
  });

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cRes, sRes] = await Promise.all([
        api.get('/clientes', {
          params: {
            ...(busqueda.trim() ? { q: busqueda.trim() } : {}),
            ...(sedeFiltro ? { sede_destino_id: sedeFiltro } : {}),
          },
        }),
        api.get('/sedes'),
      ]);
      setClientes(cRes.data.data || []);
      setSedes(sRes.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Error al cargar directorio de clientes');
    } finally {
      setLoading(false);
    }
  }, [busqueda, sedeFiltro]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const abrirCrear = () => {
    setEditando(null);
    setForm({
      tipo_documento: 'DNI',
      numero_documento: '',
      nombres_razon_social: '',
      telefono: '',
      telefono_alternativo: '',
      email: '',
      direccion_principal: '',
      referencia: '',
      ubigeo: '211101',
      sede_destino_id: sedes[0] ? String(sedes[0].id) : '1',
    });
    setReniecStatus({ loading: false, msg: '', type: '' });
    setFormError('');
    setModalOpen(true);
  };

  const abrirEditar = (cli) => {
    setEditando(cli);
    setForm({
      tipo_documento: cli.tipo_documento || 'DNI',
      numero_documento: cli.numero_documento || '',
      nombres_razon_social: cli.nombres_razon_social || '',
      telefono: cli.telefono || '',
      telefono_alternativo: cli.telefono_alternativo || '',
      email: cli.email || '',
      direccion_principal: cli.direccion_principal || '',
      referencia: cli.referencia || '',
      ubigeo: cli.ubigeo || '',
      sede_destino_id: cli.sede_destino_id ? String(cli.sede_destino_id) : '',
    });
    setReniecStatus({ loading: false, msg: '', type: '' });
    setFormError('');
    setModalOpen(true);
  };

  const buscarDocumento = async (docOverride) => {
    const doc = (docOverride ?? form.numero_documento).trim();
    if (form.tipo_documento === 'DNI' && !/^\d{8}$/.test(doc)) {
      setReniecStatus({ loading: false, msg: 'Ingrese un DNI de 8 dígitos para consultar RENIEC.', type: 'error' });
      return;
    }
    if (form.tipo_documento === 'RUC' && !/^\d{11}$/.test(doc)) {
      setReniecStatus({ loading: false, msg: 'Ingrese un RUC de 11 dígitos para consultar SUNAT.', type: 'error' });
      return;
    }

    const endpoint = form.tipo_documento === 'RUC' ? `/consulta/ruc/${doc}` : `/consulta/dni/${doc}`;
    setReniecStatus({ loading: true, msg: 'Consultando padrón oficial...', type: 'info' });
    try {
      const { data } = await api.get(endpoint);
      const d = data.data;
      const sedeMatch = sedes.find((s) => s.ubigeo === d.ubigeo);

      setForm((prev) => ({
        ...prev,
        nombres_razon_social: d.nombre_completo_razon_social || prev.nombres_razon_social,
        direccion_principal: d.direccion || prev.direccion_principal,
        ubigeo: d.ubigeo || prev.ubigeo,
        sede_destino_id: sedeMatch ? String(sedeMatch.id) : prev.sede_destino_id,
      }));

      setReniecStatus({
        loading: false,
        msg: `Validado (${data.source === 'cache' ? 'Caché' : 'RENIEC/SUNAT'}): ${d.nombre_completo_razon_social}`,
        type: 'ok',
      });
    } catch (err) {
      setReniecStatus({
        loading: false,
        msg: err.response?.data?.message || 'No se pudo consultar el documento.',
        type: 'error',
      });
    }
  };

  const handleDocChange = (val) => {
    const clean = val.replace(/\D/g, '');
    setForm((p) => ({ ...p, numero_documento: clean }));
    if (form.tipo_documento === 'DNI' && clean.length === 8 && !editando) {
      buscarDocumento(clean);
    }
  };

  const guardarCliente = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      if (editando) {
        await api.put(`/clientes/${editando.id}`, form);
      } else {
        await api.post('/clientes', form);
      }
      setModalOpen(false);
      await cargarDatos();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Error al guardar cliente');
    } finally {
      setSaving(false);
    }
  };

  const eliminarCliente = async (cli) => {
    if (!window.confirm(`¿Eliminar al cliente "${cli.nombres_razon_social}"?`)) return;
    try {
      await api.delete(`/clientes/${cli.id}`);
      await cargarDatos();
    } catch (err) {
      alert(err.response?.data?.message || 'No se pudo eliminar');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">Directorio de Clientes</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Destinatarios y clientes finales con autocompletado RENIEC por DNI
          </p>
        </div>

        <button
          type="button"
          onClick={abrirCrear}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          Nuevo Cliente
        </button>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por DNI, nombre o teléfono..."
            className="w-full pl-10 pr-3 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-amber-500"
          />
        </div>
        <select
          value={sedeFiltro}
          onChange={(e) => setSedeFiltro(e.target.value)}
          className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none focus:border-amber-500"
        >
          <option value="">Todas las sedes destino</option>
          {sedes.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nombre}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-amber-500" />
        </div>
      ) : clientes.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          <Contact2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          No hay clientes registrados.
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {clientes.map((c) => (
              <div key={c.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 shadow-sm">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-bold text-slate-900 text-sm">{c.nombres_razon_social}</p>
                    <p className="text-xs font-mono text-slate-500">
                      {c.tipo_documento} {c.numero_documento}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">
                    {c.sedeDestino?.codigo || 'Sin sede'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" /> {c.telefono}
                </p>
                {c.direccion_principal && (
                  <p className="text-xs text-slate-500 flex items-start gap-1">
                    <MapPin className="w-3.5 h-3.5 mt-0.5 text-amber-500 shrink-0" /> {c.direccion_principal}
                  </p>
                )}
                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => abrirEditar(c)}
                    className="flex-1 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => eliminarCliente(c)}
                    className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 text-xs font-semibold"
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Cliente / Documento</th>
                    <th className="px-4 py-3">Teléfono</th>
                    <th className="px-4 py-3">Dirección / Referencia</th>
                    <th className="px-4 py-3">Sede Destino</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {clientes.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{c.nombres_razon_social}</p>
                        <p className="text-xs font-mono text-slate-500">
                          {c.tipo_documento} {c.numero_documento}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-700">{c.telefono}</td>
                      <td className="px-4 py-3 text-xs text-slate-600 max-w-xs truncate">
                        {c.direccion_principal || '—'}
                        {c.referencia && <p className="text-[11px] text-slate-400">Ref: {c.referencia}</p>}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        {c.sedeDestino?.nombre || '—'}
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => abrirEditar(c)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 hover:bg-slate-100 text-xs font-semibold"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => eliminarCliente(c)}
                          className="inline-flex items-center px-2 py-1 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Modal Crear / Editar Cliente */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editando ? 'Editar Cliente' : 'Registrar Cliente'}
                </h2>
                <p className="text-xs text-slate-500">
                  Autocompletado automático al ingresar 8 dígitos de DNI (RENIEC)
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

            <form onSubmit={guardarCliente} className="p-5 space-y-4 overflow-y-auto">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm">
                  {formError}
                </div>
              )}

              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-3.5 space-y-2">
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={form.tipo_documento}
                    disabled={Boolean(editando)}
                    onChange={(e) => setForm((p) => ({ ...p, tipo_documento: e.target.value }))}
                    className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white font-semibold"
                  >
                    <option value="DNI">DNI</option>
                    <option value="RUC">RUC</option>
                    <option value="CE">CE</option>
                  </select>
                  <input
                    type="text"
                    required
                    maxLength={form.tipo_documento === 'DNI' ? 8 : 15}
                    disabled={Boolean(editando)}
                    value={form.numero_documento}
                    onChange={(e) => handleDocChange(e.target.value)}
                    placeholder="Número de documento"
                    className="flex-1 px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none focus:border-amber-500"
                  />
                  {['DNI', 'RUC'].includes(form.tipo_documento) && (
                    <button
                      type="button"
                      disabled={reniecStatus.loading}
                      onClick={() => buscarDocumento()}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
                    >
                      {reniecStatus.loading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Search className="w-4 h-4 text-amber-400" />
                      )}
                      {form.tipo_documento === 'RUC' ? 'SUNAT' : 'RENIEC'}
                    </button>
                  )}
                </div>

                {reniecStatus.msg && (
                  <p
                    className={`text-xs flex items-center gap-1.5 ${
                      reniecStatus.type === 'ok'
                        ? 'text-emerald-700'
                        : reniecStatus.type === 'error'
                          ? 'text-rose-600'
                          : 'text-slate-600'
                    }`}
                  >
                    {reniecStatus.type === 'ok' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    )}
                    {reniecStatus.msg}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nombres y Apellidos / Razón Social *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.nombres_razon_social}
                    onChange={(e) => setForm((p) => ({ ...p, nombres_razon_social: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Teléfono / Celular *</label>
                  <input
                    type="text"
                    required
                    value={form.telefono}
                    onChange={(e) => setForm((p) => ({ ...p, telefono: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sede Destino</label>
                  <select
                    value={form.sede_destino_id}
                    onChange={(e) => setForm((p) => ({ ...p, sede_destino_id: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none"
                  >
                    <option value="">Seleccione sede...</option>
                    {sedes.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nombre} ({s.ubigeo})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Dirección Principal</label>
                  <input
                    type="text"
                    value={form.direccion_principal}
                    onChange={(e) => setForm((p) => ({ ...p, direccion_principal: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-amber-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Referencia</label>
                  <input
                    type="text"
                    value={form.referencia}
                    onChange={(e) => setForm((p) => ({ ...p, referencia: e.target.value }))}
                    placeholder="Ej. A 2 cuadras del mercado, portón azul"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-amber-500"
                  />
                </div>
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
                  {editando ? 'Guardar Cambios' : 'Registrar Cliente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
