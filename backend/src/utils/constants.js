const ROLES = {
  SUPERADMIN: 'superadmin',
  ADMIN_CENTRAL: 'admin_central',
  CAJA: 'caja',
  MOTORIZADO: 'motorizado',
  CONVENIO: 'convenio',
  CLIENTE: 'cliente',
};

const ESTADO_LABELS = {
  en_origen: 'En Origen',
  en_camino: 'En Camino',
  en_almacen: 'En Almacén',
  agendado: 'Agendado',
  en_ruta: 'En Ruta',
  en_direccion: 'En Dirección',
  entregado: 'Entregado',
  visitado_nc: 'Visitado N/C',
  motivado: 'Motivado',
  devuelto: 'Devuelto',
};

const ESTADOS_ENCOMIENDA = [
  'en_origen',
  'en_camino',
  'en_almacen',
  'agendado',
  'en_ruta',
  'en_direccion',
  'entregado',
  'visitado_nc',
  'motivado',
  'devuelto',
];

const ESTADOS_TERMINALES = ['entregado', 'devuelto'];

const MAX_VISITAS_FALLIDAS = 2;

const TIPOS_CONTRATO_MOTORIZADO = {
  SUELDO_FIJO: 'sueldo_fijo',
  COMISION_70_30: 'comision_70_30',
};

const PERMISOS_CAMPOS = [
  'puede_ver_dashboard',
  'puede_crear_encomienda',
  'puede_editar_encomienda',
  'puede_anular_encomienda',
  'puede_asignar_motorizado',
  'puede_cambiar_estado_entrega',
  'puede_gestionar_convenios',
  'puede_gestionar_motorizados',
  'puede_abrir_cerrar_caja',
  'puede_registrar_pagos_convenio',
  'puede_liquidar_motorizados',
  'puede_consultar_reniec_sunat',
  'puede_ver_reportes',
  'puede_gestionar_usuarios',
  'puede_configurar_sedes',
];

module.exports = {
  ROLES,
  ESTADOS_ENCOMIENDA,
  ESTADO_LABELS,
  ESTADOS_TERMINALES,
  MAX_VISITAS_FALLIDAS,
  TIPOS_CONTRATO_MOTORIZADO,
  PERMISOS_CAMPOS,
};
