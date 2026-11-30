export const ROLES = {
  SUPERADMIN: 'superadmin',
  ADMIN_CENTRAL: 'admin_central',
  ADMIN: 'admin',
  AGENCIA: 'agencia',
  CAJA: 'caja',
  MOTORIZADO: 'motorizado',
  CONVENIO: 'convenio',
  CLIENTE: 'cliente',
};

export const HOLDING_ROLES = [
  ROLES.SUPERADMIN,
  ROLES.ADMIN_CENTRAL,
  ROLES.ADMIN,
  ROLES.AGENCIA,
  ROLES.CAJA,
  ROLES.MOTORIZADO,
];

export function getUserRoleSlug(user) {
  if (!user) return '';
  if (typeof user.rol === 'string') return user.rol.toLowerCase();
  return String(user.rol?.slug || user.role || '').toLowerCase();
}

export function getDefaultRouteForUser(user) {
  const slug = getUserRoleSlug(user);
  if (slug === ROLES.CLIENTE || slug === ROLES.CONVENIO) {
    return '/mi-envio';
  }
  return '/dashboard';
}

export const ESTADOS_ENCOMIENDA = [
  { key: 'en_origen', label: 'En Origen', color: 'bg-slate-100 text-slate-700 border-slate-200' },
  { key: 'en_camino', label: 'En Camino', color: 'bg-sky-100 text-sky-700 border-sky-200' },
  { key: 'en_almacen', label: 'En Almacén', color: 'bg-indigo-100 text-indigo-700 border-indigo-200' },
  { key: 'agendado', label: 'Agendado', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  { key: 'en_ruta', label: 'En Ruta', color: 'bg-blue-100 text-blue-700 border-blue-200' },
  { key: 'en_direccion', label: 'En Dirección', color: 'bg-violet-100 text-violet-700 border-violet-200' },
  { key: 'entregado', label: 'Entregado', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  { key: 'visitado_nc', label: 'Visitado N/C', color: 'bg-orange-100 text-orange-800 border-orange-200' },
  { key: 'motivado', label: 'Motivado', color: 'bg-rose-100 text-rose-700 border-rose-200' },
  { key: 'devuelto', label: 'Devuelto', color: 'bg-red-100 text-red-800 border-red-200' },
];

export const ESTADO_MAP = Object.fromEntries(ESTADOS_ENCOMIENDA.map((e) => [e.key, e]));

export const PERMISOS_GRUPOS = [
  {
    grupo: 'Operaciones y Encomiendas',
    items: [
      { key: 'puede_ver_dashboard', label: 'Ver Dashboard general' },
      { key: 'puede_crear_encomienda', label: 'Registrar encomiendas' },
      { key: 'puede_editar_encomienda', label: 'Editar encomiendas' },
      { key: 'puede_anular_encomienda', label: 'Anular encomiendas' },
      { key: 'puede_asignar_motorizado', label: 'Asignar motorizados' },
      { key: 'puede_cambiar_estado_entrega', label: 'Actualizar estados / entregas / llamadas' },
    ],
  },
  {
    grupo: 'Convenios y Motorizados',
    items: [
      { key: 'puede_gestionar_convenios', label: 'Gestionar Convenios (tiendas/empresas)' },
      { key: 'puede_gestionar_motorizados', label: 'Gestionar flota de Motorizados' },
      { key: 'puede_consultar_reniec_sunat', label: 'Consultar RENIEC (DNI) y SUNAT (RUC)' },
    ],
  },
  {
    grupo: 'Caja y Liquidaciones',
    items: [
      { key: 'puede_abrir_cerrar_caja', label: 'Abrir / cerrar caja y arqueo diario' },
      { key: 'puede_registrar_pagos_convenio', label: 'Registrar pagos y recibos a convenios' },
      { key: 'puede_liquidar_motorizados', label: 'Liquidar motorizados (mixta)' },
      { key: 'puede_ver_reportes', label: 'Ver reportes financieros y operativos' },
    ],
  },
  {
    grupo: 'Administración del Sistema',
    items: [
      { key: 'puede_gestionar_usuarios', label: 'Gestionar usuarios y permisos' },
      { key: 'puede_configurar_sedes', label: 'Configurar sedes (Juliaca, Azángaro, Lampa)' },
    ],
  },
];

export const CATEGORIAS_CONVENIO = [
  {
    key: 'A',
    label: 'Categoría A — Alto Volumen',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    desc: 'Tarifa preferencial máxima por alto volumen diario',
  },
  {
    key: 'B',
    label: 'Categoría B — Volumen Medio',
    badge: 'bg-blue-100 text-blue-800 border-blue-200',
    desc: 'Tarifa preferencial intermedia por frecuencia semanal',
  },
  {
    key: 'C',
    label: 'Categoría C — Estándar',
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    desc: 'Tarifa comercial estándar para tiendas afiliadas',
  },
];

export const MODULOS_SIDEBAR = [
  {
    id: 'dashboard',
    path: '/dashboard',
    label: 'Dashboard',
    shortLabel: 'Inicio',
    permiso: null,
  },
  {
    id: 'almacen',
    path: '/almacen',
    label: 'Ingreso e Inventario',
    shortLabel: 'Ingreso',
    roles: [ROLES.SUPERADMIN, ROLES.ADMIN_CENTRAL, ROLES.ADMIN, ROLES.AGENCIA, ROLES.CAJA],
  },
  {
    id: 'encomiendas',
    path: '/encomiendas',
    label: 'Encomiendas y Rutas',
    shortLabel: 'Envíos',
    permiso: null,
  },
  {
    id: 'convenios',
    path: '/convenios',
    label: 'Convenios',
    shortLabel: 'Convenios',
    roles: [ROLES.SUPERADMIN, ROLES.ADMIN_CENTRAL, ROLES.ADMIN, ROLES.AGENCIA, ROLES.CAJA],
  },
  {
    id: 'clientes',
    path: '/clientes',
    label: 'Clientes',
    shortLabel: 'Clientes',
    roles: [ROLES.SUPERADMIN, ROLES.ADMIN_CENTRAL, ROLES.ADMIN, ROLES.AGENCIA, ROLES.CAJA],
  },
  {
    id: 'motorizados',
    path: '/motorizados',
    label: 'Motorizados',
    shortLabel: 'Flota',
    roles: [ROLES.SUPERADMIN, ROLES.ADMIN_CENTRAL, ROLES.ADMIN, ROLES.AGENCIA, ROLES.CAJA],
  },
  {
    id: 'caja',
    path: '/caja',
    label: 'Caja y Liquidaciones',
    shortLabel: 'Caja',
    roles: [ROLES.SUPERADMIN, ROLES.ADMIN_CENTRAL, ROLES.ADMIN, ROLES.AGENCIA, ROLES.CAJA, ROLES.MOTORIZADO],
  },
  {
    id: 'usuarios',
    path: '/usuarios',
    label: 'Usuarios y Permisos',
    shortLabel: 'Usuarios',
    permiso: 'puede_gestionar_usuarios',
  },
];
