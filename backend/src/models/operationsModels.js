const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const { ESTADOS_ENCOMIENDA, TIPOS_CONTRATO_MOTORIZADO } = require('../utils/constants');

const Motorizado = sequelize.define(
  'motorizados',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    usuario_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, unique: true },
    sede_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    tipo_contrato: {
      type: DataTypes.ENUM(TIPOS_CONTRATO_MOTORIZADO.SUELDO_FIJO, TIPOS_CONTRATO_MOTORIZADO.COMISION_70_30),
      allowNull: false,
      defaultValue: TIPOS_CONTRATO_MOTORIZADO.COMISION_70_30,
    },
    sueldo_base: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0.0 },
    porcentaje_motorizado: { type: DataTypes.DECIMAL(5, 2), allowNull: false, defaultValue: 70.0 },
    porcentaje_empresa: { type: DataTypes.DECIMAL(5, 2), allowNull: false, defaultValue: 30.0 },
    placa_vehiculo: { type: DataTypes.STRING(15), allowNull: true },
    tipo_vehiculo: {
      type: DataTypes.ENUM('moto', 'motokar', 'furgon', 'auto'),
      allowNull: false,
      defaultValue: 'moto',
    },
    licencia_conducir: { type: DataTypes.STRING(30), allowNull: true },
    soat_vencimiento: { type: DataTypes.DATEONLY, allowNull: true },
    disponible: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    estado: { type: DataTypes.ENUM('activo', 'inactivo'), allowNull: false, defaultValue: 'activo' },
  },
  { tableName: 'motorizados' }
);

const Cliente = sequelize.define(
  'clientes',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    tipo_documento: {
      type: DataTypes.ENUM('DNI', 'RUC', 'CE', 'PASAPORTE'),
      allowNull: false,
      defaultValue: 'DNI',
    },
    numero_documento: { type: DataTypes.STRING(15), allowNull: false },
    nombres_razon_social: { type: DataTypes.STRING(180), allowNull: false },
    telefono: { type: DataTypes.STRING(20), allowNull: false },
    telefono_alternativo: { type: DataTypes.STRING(20), allowNull: true },
    email: { type: DataTypes.STRING(120), allowNull: true },
    direccion_principal: { type: DataTypes.STRING(255), allowNull: true },
    referencia: { type: DataTypes.STRING(255), allowNull: true },
    ubigeo: { type: DataTypes.CHAR(6), allowNull: true },
    sede_destino_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  },
  { tableName: 'clientes' }
);

const ConsultaApiCache = sequelize.define(
  'consultas_api_cache',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    tipo_documento: { type: DataTypes.ENUM('DNI', 'RUC'), allowNull: false },
    numero_documento: { type: DataTypes.STRING(11), allowNull: false },
    fuente_api: { type: DataTypes.STRING(50), allowNull: false, defaultValue: 'apis.net.pe' },
    nombre_completo_razon_social: { type: DataTypes.STRING(200), allowNull: false },
    direccion: { type: DataTypes.STRING(255), allowNull: true },
    ubigeo: { type: DataTypes.CHAR(6), allowNull: true },
    departamento: { type: DataTypes.STRING(80), allowNull: true },
    provincia: { type: DataTypes.STRING(80), allowNull: true },
    distrito: { type: DataTypes.STRING(80), allowNull: true },
    estado_contribuyente: { type: DataTypes.STRING(40), allowNull: true },
    condicion_contribuyente: { type: DataTypes.STRING(40), allowNull: true },
    payload_json: { type: DataTypes.JSON, allowNull: true },
    consultado_en: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    expira_en: { type: DataTypes.DATE, allowNull: false },
  },
  { tableName: 'consultas_api_cache', timestamps: false }
);

const TarifaEnvio = sequelize.define(
  'tarifas_envio',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    sede_origen_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    sede_destino_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    ubigeo_destino: { type: DataTypes.CHAR(6), allowNull: true },
    categoria: {
      type: DataTypes.ENUM('GENERAL', 'A', 'B', 'C'),
      allowNull: false,
      defaultValue: 'GENERAL',
    },
    tipo_servicio: {
      type: DataTypes.ENUM('express', 'normal', 'programado'),
      allowNull: false,
      defaultValue: 'normal',
    },
    tarifa_base: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 8.0 },
    peso_base_kg: { type: DataTypes.DECIMAL(6, 2), allowNull: false, defaultValue: 1.0 },
    tarifa_kg_adicional: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 2.0 },
    activo: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  },
  { tableName: 'tarifas_envio' }
);

const Encomienda = sequelize.define(
  'encomiendas',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    codigo_tracking: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    convenio_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    cliente_destinatario_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    sede_origen_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    sede_destino_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    motorizado_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    registrado_por_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    estado_actual: {
      type: DataTypes.ENUM(...ESTADOS_ENCOMIENDA),
      allowNull: false,
      defaultValue: 'en_origen',
    },
    descripcion_contenido: { type: DataTypes.STRING(255), allowNull: false },
    peso_kg: { type: DataTypes.DECIMAL(8, 2), allowNull: false, defaultValue: 1.0 },
    cantidad_paquetes: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
    direccion_entrega: { type: DataTypes.STRING(255), allowNull: false },
    referencia_entrega: { type: DataTypes.STRING(255), allowNull: true },
    ubigeo_entrega: { type: DataTypes.CHAR(6), allowNull: true },
    telefono_contacto: { type: DataTypes.STRING(20), allowNull: false },
    monto_cobrar_cod: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0.0 },
    costo_envio: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0.0 },
    quien_paga_envio: {
      type: DataTypes.ENUM('convenio', 'destinatario', 'remitente'),
      allowNull: false,
      defaultValue: 'convenio',
    },
    metodo_pago_cobrado: {
      type: DataTypes.ENUM('pendiente', 'efectivo', 'yape', 'plin', 'transferencia', 'pos'),
      allowNull: false,
      defaultValue: 'pendiente',
    },
    intentos_visita: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, defaultValue: 0 },
    max_visitas: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, defaultValue: 2 },
    fecha_agendada: { type: DataTypes.DATEONLY, allowNull: true },
    fecha_entrega_real: { type: DataTypes.DATE, allowNull: true },
    observaciones: { type: DataTypes.TEXT, allowNull: true },
    foto_evidencia_url: { type: DataTypes.STRING(255), allowNull: true },
    firma_receptor_nombre: { type: DataTypes.STRING(150), allowNull: true },
    firma_receptor_dni: { type: DataTypes.STRING(15), allowNull: true },
    liquidacion_motorizado_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    pago_convenio_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  },
  { tableName: 'encomiendas' }
);

const HistorialEstadoEncomienda = sequelize.define(
  'historial_estados_encomienda',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    encomienda_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    estado_anterior: { type: DataTypes.STRING(30), allowNull: true },
    estado_nuevo: { type: DataTypes.ENUM(...ESTADOS_ENCOMIENDA), allowNull: false },
    usuario_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    sede_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    motorizado_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    comentario: { type: DataTypes.STRING(255), allowNull: true },
    latitud: { type: DataTypes.DECIMAL(10, 7), allowNull: true },
    longitud: { type: DataTypes.DECIMAL(10, 7), allowNull: true },
    fecha_evento: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  },
  { tableName: 'historial_estados_encomienda', timestamps: false }
);

const RegistroLlamada = sequelize.define(
  'registro_llamadas',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    encomienda_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    usuario_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    numero_marcado: { type: DataTypes.STRING(20), allowNull: false },
    resultado_llamada: {
      type: DataTypes.ENUM(
        'no_contesta',
        'apagado',
        'buzon',
        'numero_equivocado',
        'contesto_reagendo',
        'contesto_rechazo'
      ),
      allowNull: false,
    },
    duracion_segundos: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
    observacion: { type: DataTypes.STRING(255), allowNull: true },
    evidencia_captura_url: { type: DataTypes.STRING(255), allowNull: true },
    validado_para_visita_nc: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    fecha_llamada: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  },
  { tableName: 'registro_llamadas', timestamps: false }
);

module.exports = {
  Motorizado,
  Cliente,
  ConsultaApiCache,
  TarifaEnvio,
  Encomienda,
  HistorialEstadoEncomienda,
  RegistroLlamada,
};
