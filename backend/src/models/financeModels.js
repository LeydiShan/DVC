const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const { TIPOS_CONTRATO_MOTORIZADO } = require('../utils/constants');

const LiquidacionCaja = sequelize.define(
  'liquidaciones_caja',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    sede_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    usuario_caja_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    fecha_arqueo: { type: DataTypes.DATEONLY, allowNull: false },
    monto_apertura: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0.0 },
    total_ingresos_efectivo: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0.0 },
    total_ingresos_digital: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0.0 },
    total_egresos: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0.0 },
    saldo_esperado_efectivo: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0.0 },
    saldo_real_contado: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    diferencia: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    estado: {
      type: DataTypes.ENUM('abierta', 'cerrada', 'observada'),
      allowNull: false,
      defaultValue: 'abierta',
    },
    observaciones: { type: DataTypes.TEXT, allowNull: true },
    fecha_apertura: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    fecha_cierre: { type: DataTypes.DATE, allowNull: true },
    cerrado_por_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  },
  { tableName: 'liquidaciones_caja' }
);

const LiquidacionMotorizado = sequelize.define(
  'liquidaciones_motorizados',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    codigo_liquidacion: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    motorizado_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    sede_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    tipo_contrato_aplicado: {
      type: DataTypes.ENUM(TIPOS_CONTRATO_MOTORIZADO.SUELDO_FIJO, TIPOS_CONTRATO_MOTORIZADO.COMISION_70_30),
      allowNull: false,
    },
    fecha_inicio: { type: DataTypes.DATEONLY, allowNull: false },
    fecha_fin: { type: DataTypes.DATEONLY, allowNull: false },
    cantidad_entregas: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
    total_costo_envios: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0.0 },
    total_cod_recaudado: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0.0 },
    monto_motorizado: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0.0 },
    monto_empresa: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0.0 },
    estado: {
      type: DataTypes.ENUM('borrador', 'aprobada', 'pagada'),
      allowNull: false,
      defaultValue: 'borrador',
    },
    observaciones: { type: DataTypes.TEXT, allowNull: true },
    liquidado_por_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    fecha_pago: { type: DataTypes.DATE, allowNull: true },
  },
  { tableName: 'liquidaciones_motorizados' }
);

const PagoConvenio = sequelize.define(
  'pagos_convenios',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    numero_recibo: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    convenio_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    sede_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    fecha_inicio_periodo: { type: DataTypes.DATEONLY, allowNull: false },
    fecha_fin_periodo: { type: DataTypes.DATEONLY, allowNull: false },
    cantidad_encomiendas: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
    total_recaudado_cod: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0.0 },
    total_descuento_envios: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0.0 },
    total_comisiones: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0.0 },
    monto_neto_pagar: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0.0 },
    metodo_pago: {
      type: DataTypes.ENUM('efectivo', 'transferencia', 'yape', 'plin', 'cheque'),
      allowNull: false,
      defaultValue: 'transferencia',
    },
    numero_operacion: { type: DataTypes.STRING(60), allowNull: true },
    comprobante_url: { type: DataTypes.STRING(255), allowNull: true },
    estado: {
      type: DataTypes.ENUM('pendiente', 'pagado', 'anulado'),
      allowNull: false,
      defaultValue: 'pendiente',
    },
    observaciones: { type: DataTypes.TEXT, allowNull: true },
    registrado_por_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    fecha_pago: { type: DataTypes.DATE, allowNull: true },
  },
  { tableName: 'pagos_convenios' }
);

const MovimientoCaja = sequelize.define(
  'movimientos_caja',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    liquidacion_caja_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    sede_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    usuario_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    encomienda_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    pago_convenio_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    liquidacion_motorizado_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    tipo_movimiento: { type: DataTypes.ENUM('ingreso', 'egreso'), allowNull: false },
    categoria: {
      type: DataTypes.ENUM(
        'cobro_cod',
        'cobro_envio',
        'pago_convenio',
        'pago_motorizado',
        'gasto_operativo',
        'ajuste'
      ),
      allowNull: false,
    },
    metodo_pago: {
      type: DataTypes.ENUM('efectivo', 'yape', 'plin', 'transferencia', 'pos'),
      allowNull: false,
      defaultValue: 'efectivo',
    },
    monto: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    concepto: { type: DataTypes.STRING(255), allowNull: false },
    referencia_operacion: { type: DataTypes.STRING(80), allowNull: true },
    fecha_movimiento: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  },
  { tableName: 'movimientos_caja', timestamps: false }
);

module.exports = {
  LiquidacionCaja,
  LiquidacionMotorizado,
  PagoConvenio,
  MovimientoCaja,
};
