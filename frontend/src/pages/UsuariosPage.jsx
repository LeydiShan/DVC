import { useEffect, useState, useCallback } from 'react';
import {
  UserPlus,
  Search,
  Shield,
  CheckSquare,
  Edit3,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  MapPin,
} from 'lucide-react';
import api from '../services/api';
import { PERMISOS_GRUPOS, ROLES } from '../utils/constants';

const DEFAULT_PERMISOS = Object.fromEntries(
  PERMISOS_GRUPOS.flatMap((g) => g.items.map((i) => [i.key, false]))
);

function getPermisosPorRol(slug) {
  const base = { ...DEFAULT_PERMISOS };
  if (slug === ROLES.SUPERADMIN) {
    Object.keys(base).forEach((k) => (base[k] = true));
  } else if (slug === ROLES.ADMIN_CENTRAL) {
    Object.assign(base, {
      puede_ver_dashboard: true,
      puede_crear_encomienda: true,
      puede_editar_encomienda: true,
      puede_asignar_motorizado: true,
      puede_cambiar_estado_entrega: true,
      puede_gestionar_convenios: true,
      puede_gestionar_motorizados: true,
      puede_consultar_reniec_sunat: true,
      puede_ver_reportes: true,
    });
  } else if (slug === ROLES.CAJA) {
    Object.assign(base, {
      puede_ver_dashboard: true,
      puede_crear_encomienda: true,
      puede_abrir_cerrar_caja: true,
      puede_registrar_pagos_convenio: true,
      puede_liquidar_motorizados: true,
      puede_consultar_reniec_sunat: true,
      puede_ver_reportes: true,
    });
  } else if (slug === ROLES.MOTORIZADO) {
    base.puede_cambiar_estado_entrega = true;
  } else if (slug === ROLES.CONVENIO) {
    Object.assign(base, {
      puede_ver_dashboard: true,
      puede_crear_encomienda: true,
      puede_consultar_reniec_sunat: true,
    });
  }
  return base;
}

export default function UsuariosPage() {
  const [usuarios, setUsuarios] = useState([]);
  const [roles, setRoles] = useState([]);
  const [sedes, setSedes] = useState([]);
  const [convenios, setConvenios] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [rolFiltro, setRolFiltro] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal crear/editar usuario
  const [modalUsuarioOpen, setModalUsuarioOpen] = useState(false);
  const [editandoUsuario, setEditandoUsuario] = useState(null);
  const [form, setForm] = useState({
    dni: '',
    nombres: '',
    apellidos: '',
    email: '',
    telefono: '',
    password: '',
    rol_id: '',
    sede_id: '1',
    convenio_id: '',
    estado: 'activo',
    tipo_contrato: 'comision_70_30',
    sueldo_base: '0',
    placa_vehiculo: '',
    tipo_vehiculo: 'moto',
  });
  const [permisosForm, setPermisosForm] = useState({ ...DEFAULT_PERMISOS });
  const [reniecStatus, setReniecStatus] = useState({ loading: false, msg: '', type: '' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Modal rápido de permisos
  const [permisosModalUser, setPermisosModalUser] = useState(null);
  const [permisosModalState, setPermisosModalState] = useState({ ...DEFAULT_PERMISOS });

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [uRes, rRes, sRes, cRes] = await Promise.all([
        api.get('/usuarios'),
        api.get('/usuarios/roles'),
        api.get('/sedes'),
        api.get('/convenios'),
      ]);
      setUsuarios(uRes.data.data || []);
      setRoles(rRes.data.data || []);
      setSedes(sRes.data.data || []);
      setConvenios(cRes.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Error al cargar usuarios');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const selectedRoleObj = roles.find((r) => String(r.id) === String(form.rol_id));

  const abrirModalCrear = () => {
    const defaultRol = roles.find((r) => r.slug === ROLES.ADMIN_CENTRAL) || roles[0];
    setEditandoUsuario(null);
    setForm({
      dni: '',
      nombres: '',
      apellidos: '',
      email: '',
      telefono: '',
      password: '',
      rol_id: defaultRol ? String(defaultRol.id) : '',
      sede_id: sedes[0] ? String(sedes[0].id) : '',
      convenio_id: '',
      estado: 'activo',
      tipo_contrato: 'comision_70_30',
      sueldo_base: '0',
      placa_vehiculo: '',
      tipo_vehiculo: 'moto',
    });
    setPermisosForm(getPermisosPorRol(defaultRol?.slug));
    setReniecStatus({ loading: false, msg: '', type: '' });
    setFormError('');
    setModalUsuarioOpen(true);
  };

  const abrirModalEditar = (u) => {
    setEditandoUsuario(u);
    setForm({
      dni: u.dni || '',
      nombres: u.nombres || '',
      apellidos: u.apellidos || '',
      email: u.email || '',
      telefono: u.telefono || '',
      password: '',
      rol_id: String(u.rol_id || ''),
      sede_id: u.sede_id ? String(u.sede_id) : '',
      convenio_id: u.convenio_id ? String(u.convenio_id) : '',
      estado: u.estado || 'activo',
      tipo_contrato: u.perfilMotorizado?.tipo_contrato || 'comision_70_30',
      sueldo_base: String(u.perfilMotorizado?.sueldo_base || '0'),
      placa_vehiculo: u.perfilMotorizado?.placa_vehiculo || '',
      tipo_vehiculo: u.perfilMotorizado?.tipo_vehiculo || 'moto',
    });
    const perms = { ...DEFAULT_PERMISOS };
    if (u.permisos) {
      Object.keys(perms).forEach((k) => {
        perms[k] = Boolean(u.permisos[k]);
      });
    }
    setPermisosForm(perms);
    setReniecStatus({ loading: false, msg: '', type: '' });
    setFormError('');
    setModalUsuarioOpen(true);
  };

  const handleRoleChange = (newRolId) => {
    setForm((prev) => ({ ...prev, rol_id: newRolId }));
    if (!editandoUsuario) {
      const rolObj = roles.find((r) => String(r.id) === String(newRolId));
      setPermisosForm(getPermisosPorRol(rolObj?.slug));
    }
  };

  const consultarReniec = async () => {
    const dniLimpio = form.dni.trim();
    if (!/^\d{8}$/.test(dniLimpio)) {
      setReniecStatus({
        loading: false,
        msg: 'Ingrese un DNI válido de 8 dígitos para consultar en RENIEC.',
        type: 'error',
      });
      return;
    }

    setReniecStatus({ loading: true, msg: 'Consultando RENIEC...', type: 'info' });
    try {
      const { data } = await api.get(`/consulta/dni/${dniLimpio}`);
      const record = data.data;
      const payload = record?.payload_json || {};

      let nombres = payload.nombres || '';
      let apellidos = [payload.apellidoPaterno, payload.apellidoMaterno].filter(Boolean).join(' ').trim();

      if (!nombres && record?.nombre_completo_razon_social) {
        const parts = record.nombre_completo_razon_social.trim().split(/\s+/);
        if (parts.length >= 3) {
          apellidos = parts.slice(-2).join(' ');
          nombres = parts.slice(0, -2).join(' ');
        } else {
          nombres = record.nombre_completo_razon_social;
        }
      }

      setForm((prev) => ({
        ...prev,
        nombres: nombres || prev.nombres,
        apellidos: apellidos || prev.apellidos,
      }));

      setReniecStatus({
        loading: false,
        msg: `RENIEC OK (${data.source === 'cache' ? 'Desde caché' : 'API RENIEC'}): ${record?.nombre_completo_razon_social}`,
        type: 'ok',
      });
    } catch (err) {
      setReniecStatus({
        loading: false,
        msg: err.response?.data?.message || 'No se pudo consultar el DNI en RENIEC.',
        type: 'error',
      });
    }
  };

  const handleGuardarUsuario = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);

    try {
      if (editandoUsuario) {
        await api.put(`/usuarios/${editandoUsuario.id}`, {
          rol_id: Number(form.rol_id),
          sede_id: form.sede_id ? Number(form.sede_id) : null,
          convenio_id:
            selectedRoleObj?.slug === ROLES.CONVENIO && form.convenio_id ? Number(form.convenio_id) : null,
          nombres: form.nombres,
          apellidos: form.apellidos,
          email: form.email,
          telefono: form.telefono,
          estado: form.estado,
          ...(form.password ? { password: form.password } : {}),
        });
        await api.put(`/usuarios/${editandoUsuario.id}/permisos`, permisosForm);
      } else {
        await api.post('/usuarios', {
          rol_id: Number(form.rol_id),
          sede_id: form.sede_id ? Number(form.sede_id) : null,
          convenio_id:
            selectedRoleObj?.slug === ROLES.CONVENIO && form.convenio_id ? Number(form.convenio_id) : null,
          dni: form.dni.trim(),
          nombres: form.nombres.trim(),
          apellidos: form.apellidos.trim(),
          email: form.email.trim(),
          telefono: form.telefono.trim(),
          password: form.password,
          permisos: permisosForm,
          ...(selectedRoleObj?.slug === ROLES.MOTORIZADO
            ? {
                motorizado: {
                  sede_id: Number(form.sede_id || 1),
                  tipo_contrato: form.tipo_contrato,
                  sueldo_base: Number(form.sueldo_base || 0),
                  placa_vehiculo: form.placa_vehiculo,
                  tipo_vehiculo: form.tipo_vehiculo,
                },
              }
            : {}),
        });
      }

      setModalUsuarioOpen(false);
      await cargarDatos();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Error al guardar usuario');
    } finally {
      setSaving(false);
    }
  };

  const abrirSoloPermisos = (u) => {
    const perms = { ...DEFAULT_PERMISOS };
    if (u.permisos) {
      Object.keys(perms).forEach((k) => {
        perms[k] = Boolean(u.permisos[k]);
      });
    }
    setPermisosModalState(perms);
    setPermisosModalUser(u);
  };

  const guardarSoloPermisos = async () => {
    if (!permisosModalUser) return;
    setSaving(true);
    try {
      await api.put(`/usuarios/${permisosModalUser.id}/permisos`, permisosModalState);
      setPermisosModalUser(null);
      await cargarDatos();
    } catch (err) {
      alert(err.response?.data?.message || 'No se pudieron actualizar los permisos');
    } finally {
      setSaving(false);
    }
  };

  const usuariosFiltrados = usuarios.filter((u) => {
    const term = busqueda.trim().toLowerCase();
    const matchTexto =
      !term ||
      u.dni?.includes(term) ||
      `${u.nombres} ${u.apellidos}`.toLowerCase().includes(term) ||
      u.email?.toLowerCase().includes(term);
    const matchRol = !rolFiltro || u.rol?.slug === rolFiltro;
    return matchTexto && matchRol;
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Gestión de Usuarios y Permisos
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Validación RENIEC por DNI, asignación de sedes/convenios y casillas granulares de acceso
          </p>
        </div>

        <button
          type="button"
          onClick={abrirModalCrear}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm shadow-sm transition"
        >
          <UserPlus className="w-4 h-4" />
          Nuevo Usuario
        </button>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por DNI, nombre o correo..."
            className="w-full pl-10 pr-3 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-amber-500"
          />
        </div>
        <select
          value={rolFiltro}
          onChange={(e) => setRolFiltro(e.target.value)}
          className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white text-slate-700 outline-none focus:border-amber-500"
        >
          <option value="">Todos los roles</option>
          {roles.map((r) => (
            <option key={r.id} value={r.slug}>
              {r.nombre}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {/* Listado Desktop + Mobile-First Cards */}
      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-amber-500" />
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {usuariosFiltrados.map((u) => (
              <div key={u.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900 text-sm">
                      {u.nombres} {u.apellidos}
                    </p>
                    <p className="text-xs text-slate-500">
                      DNI: {u.dni} · {u.email}
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-900 text-white">
                    {u.rol?.nombre}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-amber-500" />
                    {u.sede?.nombre || u.convenio?.nombre_comercial || 'Multi-Sede'}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-semibold ${
                      u.estado === 'activo' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {u.estado}
                  </span>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => abrirSoloPermisos(u)}
                    className="flex-1 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5"
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    Permisos
                  </button>
                  <button
                    type="button"
                    onClick={() => abrirModalEditar(u)}
                    className="flex-1 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Editar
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
                    <th className="px-4 py-3 font-semibold">Usuario / DNI</th>
                    <th className="px-4 py-3 font-semibold">Rol</th>
                    <th className="px-4 py-3 font-semibold">Sede / Convenio</th>
                    <th className="px-4 py-3 font-semibold">Permisos activos</th>
                    <th className="px-4 py-3 font-semibold">Estado</th>
                    <th className="px-4 py-3 font-semibold text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {usuariosFiltrados.map((u) => {
                    const activePermCount = u.permisos
                      ? Object.entries(u.permisos).filter(([k, v]) => k.startsWith('puede_') && v).length
                      : 0;
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900">
                            {u.nombres} {u.apellidos}
                          </p>
                          <p className="text-xs text-slate-500">
                            DNI {u.dni} · {u.email}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-900 text-white">
                            <Shield className="w-3 h-3 text-amber-400" />
                            {u.rol?.nombre}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">
                          {u.sede?.nombre || 'Multi-Sede'}
                          {u.convenio && (
                            <p className="text-[11px] text-amber-700 font-semibold">
                              Convenio: {u.convenio.nombre_comercial}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => abrirSoloPermisos(u)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold transition"
                          >
                            <CheckSquare className="w-3.5 h-3.5" />
                            {activePermCount} / 15 casillas
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                              u.estado === 'activo'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-rose-100 text-rose-700'
                            }`}
                          >
                            {u.estado}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => abrirModalEditar(u)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-xs font-semibold text-slate-700"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Editar
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Modal Crear / Editar Usuario con Botón RENIEC y Casillas de Permisos */}
      {modalUsuarioOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editandoUsuario ? 'Editar Usuario' : 'Registrar Nuevo Usuario'}
                </h2>
                <p className="text-xs text-slate-500">
                  Use la búsqueda RENIEC por DNI para autocompletar nombres y apellidos
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalUsuarioOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGuardarUsuario} className="p-5 space-y-5 overflow-y-auto">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm">
                  {formError}
                </div>
              )}

              {/* DNI + Botón RENIEC */}
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-2.5">
                <label className="block text-xs font-bold text-slate-700">
                  Documento Nacional de Identidad (DNI)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    maxLength={8}
                    disabled={Boolean(editandoUsuario)}
                    value={form.dni}
                    onChange={(e) => setForm((p) => ({ ...p, dni: e.target.value.replace(/\D/g, '') }))}
                    placeholder="8 dígitos numéricos"
                    className="flex-1 px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 bg-white disabled:bg-slate-100 outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={consultarReniec}
                    disabled={reniecStatus.loading || Boolean(editandoUsuario)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs sm:text-sm font-bold transition"
                  >
                    {reniecStatus.loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Search className="w-4 h-4 text-amber-400" />
                    )}
                    Buscar en RENIEC
                  </button>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nombres *</label>
                  <input
                    type="text"
                    required
                    value={form.nombres}
                    onChange={(e) => setForm((p) => ({ ...p, nombres: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Apellidos *</label>
                  <input
                    type="text"
                    required
                    value={form.apellidos}
                    onChange={(e) => setForm((p) => ({ ...p, apellidos: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Correo electrónico *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Teléfono</label>
                  <input
                    type="text"
                    value={form.telefono}
                    onChange={(e) => setForm((p) => ({ ...p, telefono: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Rol *</label>
                  <select
                    required
                    value={form.rol_id}
                    onChange={(e) => handleRoleChange(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none focus:border-amber-500"
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sede Operativa</label>
                  <select
                    value={form.sede_id}
                    onChange={(e) => setForm((p) => ({ ...p, sede_id: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none focus:border-amber-500"
                  >
                    <option value="">Multi-Sede (Global)</option>
                    {sedes.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nombre} ({s.ubigeo})
                      </option>
                    ))}
                  </select>
                </div>

                {selectedRoleObj?.slug === ROLES.CONVENIO && (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Convenio vinculado (aislamiento de panel) *
                    </label>
                    <select
                      required
                      value={form.convenio_id}
                      onChange={(e) => setForm((p) => ({ ...p, convenio_id: e.target.value }))}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-amber-400 bg-amber-50/40 outline-none"
                    >
                      <option value="">Seleccione un convenio...</option>
                      {convenios.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nombre_comercial} (RUC {c.ruc})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {selectedRoleObj?.slug === ROLES.MOTORIZADO && !editandoUsuario && (
                  <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3 bg-blue-50/50 border border-blue-200 rounded-xl p-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Liquidación / Contrato
                      </label>
                      <select
                        value={form.tipo_contrato}
                        onChange={(e) => setForm((p) => ({ ...p, tipo_contrato: e.target.value }))}
                        className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                      >
                        <option value="comision_70_30">Comisión 70% / 30%</option>
                        <option value="sueldo_fijo">Sueldo fijo (100% empresa)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Placa vehículo</label>
                      <input
                        type="text"
                        value={form.placa_vehiculo}
                        onChange={(e) => setForm((p) => ({ ...p, placa_vehiculo: e.target.value }))}
                        placeholder="Ej. ABC-123"
                        className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Tipo vehículo</label>
                      <select
                        value={form.tipo_vehiculo}
                        onChange={(e) => setForm((p) => ({ ...p, tipo_vehiculo: e.target.value }))}
                        className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                      >
                        <option value="moto">Moto lineal</option>
                        <option value="motokar">Motokar</option>
                        <option value="furgon">Furgón</option>
                        <option value="auto">Auto</option>
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {editandoUsuario ? 'Nueva contraseña (opcional)' : 'Contraseña *'}
                  </label>
                  <input
                    type="password"
                    required={!editandoUsuario}
                    minLength={8}
                    value={form.password}
                    onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                    placeholder="Mínimo 8 caracteres"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-amber-500"
                  />
                </div>

                {editandoUsuario && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Estado</label>
                    <select
                      value={form.estado}
                      onChange={(e) => setForm((p) => ({ ...p, estado: e.target.value }))}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none focus:border-amber-500"
                    >
                      <option value="activo">Activo</option>
                      <option value="inactivo">Inactivo</option>
                      <option value="suspendido">Suspendido</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Casillas de permisos (permisos_usuario) */}
              <div className="space-y-3 border-t border-slate-200 pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    Casillas de Permisos (`permisos_usuario`)
                  </h3>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setPermisosForm(Object.fromEntries(Object.keys(DEFAULT_PERMISOS).map((k) => [k, true])))
                      }
                      className="text-xs font-semibold text-amber-700 hover:underline"
                    >
                      Marcar todos
                    </button>
                    <button
                      type="button"
                      onClick={() => setPermisosForm({ ...DEFAULT_PERMISOS })}
                      className="text-xs font-semibold text-slate-500 hover:underline"
                    >
                      Limpiar
                    </button>
                  </div>
                </div>

                <PermisosCheckboxesGrid state={permisosForm} onChange={setPermisosForm} />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalUsuarioOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold flex items-center gap-2"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editandoUsuario ? 'Guardar cambios' : 'Crear usuario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal rápido solo para casillas de permisos */}
      {permisosModalUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Permisos de {permisosModalUser.nombres} {permisosModalUser.apellidos}
                </h2>
                <p className="text-xs text-slate-500">Rol: {permisosModalUser.rol?.nombre}</p>
              </div>
              <button
                type="button"
                onClick={() => setPermisosModalUser(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto">
              <PermisosCheckboxesGrid state={permisosModalState} onChange={setPermisosModalState} />
            </div>
            <div className="px-5 py-3.5 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPermisosModalUser(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold text-slate-700"
              >
                Cerrar
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={guardarSoloPermisos}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold flex items-center gap-2"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Guardar permisos
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PermisosCheckboxesGrid({ state, onChange }) {
  const toggle = (key) => {
    onChange((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
      {PERMISOS_GRUPOS.map((grupo) => (
        <div key={grupo.grupo} className="rounded-xl border border-slate-200 p-3 bg-slate-50/60 space-y-2">
          <p className="text-xs font-bold text-slate-800 uppercase tracking-wide">{grupo.grupo}</p>
          <div className="space-y-1.5">
            {grupo.items.map((item) => (
              <label
                key={item.key}
                className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer select-none"
              >
                <input
                  type="checkbox"
                  checked={Boolean(state[item.key])}
                  onChange={() => toggle(item.key)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-amber-500 focus:ring-amber-500"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
