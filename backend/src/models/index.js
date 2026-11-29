const { sequelize } = require('../config/database');
const { Sede, Rol, Convenio, Usuario, PermisoUsuario } = require('./coreModels');
const {
  Motorizado,
  Cliente,
  ConsultaApiCache,
  TarifaEnvio,
  Encomienda,
  HistorialEstadoEncomienda,
  RegistroLlamada,
} = require('./operationsModels');
const {
  LiquidacionCaja,
  LiquidacionMotorizado,
  PagoConvenio,
  MovimientoCaja,
} = require('./financeModels');

// Relaciones Core
Rol.hasMany(Usuario, { foreignKey: 'rol_id', as: 'usuarios' });
Usuario.belongsTo(Rol, { foreignKey: 'rol_id', as: 'rol' });

Sede.hasMany(Usuario, { foreignKey: 'sede_id', as: 'usuarios' });
Usuario.belongsTo(Sede, { foreignKey: 'sede_id', as: 'sede' });

Convenio.hasMany(Usuario, { foreignKey: 'convenio_id', as: 'usuarios' });
Usuario.belongsTo(Convenio, { foreignKey: 'convenio_id', as: 'convenio' });

Sede.hasMany(Convenio, { foreignKey: 'sede_origen_id', as: 'convenios' });
Convenio.belongsTo(Sede, { foreignKey: 'sede_origen_id', as: 'sedeOrigen' });

Usuario.hasOne(PermisoUsuario, { foreignKey: 'usuario_id', as: 'permisos' });
PermisoUsuario.belongsTo(Usuario, { foreignKey: 'usuario_id', as: 'usuario' });

// Motorizados
Usuario.hasOne(Motorizado, { foreignKey: 'usuario_id', as: 'perfilMotorizado' });
Motorizado.belongsTo(Usuario, { foreignKey: 'usuario_id', as: 'usuario' });
Sede.hasMany(Motorizado, { foreignKey: 'sede_id', as: 'motorizados' });
Motorizado.belongsTo(Sede, { foreignKey: 'sede_id', as: 'sede' });

// Clientes & Tarifas
Sede.hasMany(Cliente, { foreignKey: 'sede_destino_id', as: 'clientes' });
Cliente.belongsTo(Sede, { foreignKey: 'sede_destino_id', as: 'sedeDestino' });

TarifaEnvio.belongsTo(Sede, { foreignKey: 'sede_origen_id', as: 'sedeOrigen' });
TarifaEnvio.belongsTo(Sede, { foreignKey: 'sede_destino_id', as: 'sedeDestino' });

// Encomiendas
Convenio.hasMany(Encomienda, { foreignKey: 'convenio_id', as: 'encomiendas' });
Encomienda.belongsTo(Convenio, { foreignKey: 'convenio_id', as: 'convenio' });

Cliente.hasMany(Encomienda, { foreignKey: 'cliente_destinatario_id', as: 'encomiendas' });
Encomienda.belongsTo(Cliente, { foreignKey: 'cliente_destinatario_id', as: 'destinatario' });

Encomienda.belongsTo(Sede, { foreignKey: 'sede_origen_id', as: 'sedeOrigen' });
Encomienda.belongsTo(Sede, { foreignKey: 'sede_destino_id', as: 'sedeDestino' });

Motorizado.hasMany(Encomienda, { foreignKey: 'motorizado_id', as: 'encomiendas' });
Encomienda.belongsTo(Motorizado, { foreignKey: 'motorizado_id', as: 'motorizado' });

Encomienda.belongsTo(Usuario, { foreignKey: 'registrado_por_id', as: 'registradoPor' });

Encomienda.hasMany(HistorialEstadoEncomienda, { foreignKey: 'encomienda_id', as: 'historial' });
HistorialEstadoEncomienda.belongsTo(Encomienda, { foreignKey: 'encomienda_id', as: 'encomienda' });
HistorialEstadoEncomienda.belongsTo(Usuario, { foreignKey: 'usuario_id', as: 'usuario' });
HistorialEstadoEncomienda.belongsTo(Sede, { foreignKey: 'sede_id', as: 'sede' });
HistorialEstadoEncomienda.belongsTo(Motorizado, { foreignKey: 'motorizado_id', as: 'motorizado' });

Encomienda.hasMany(RegistroLlamada, { foreignKey: 'encomienda_id', as: 'llamadas' });
RegistroLlamada.belongsTo(Encomienda, { foreignKey: 'encomienda_id', as: 'encomienda' });
RegistroLlamada.belongsTo(Usuario, { foreignKey: 'usuario_id', as: 'usuario' });

// Liquidaciones y Finanzas
LiquidacionCaja.belongsTo(Sede, { foreignKey: 'sede_id', as: 'sede' });
LiquidacionCaja.belongsTo(Usuario, { foreignKey: 'usuario_caja_id', as: 'cajero' });
LiquidacionCaja.belongsTo(Usuario, { foreignKey: 'cerrado_por_id', as: 'cerradoPor' });
LiquidacionCaja.hasMany(MovimientoCaja, { foreignKey: 'liquidacion_caja_id', as: 'movimientos' });

MovimientoCaja.belongsTo(LiquidacionCaja, { foreignKey: 'liquidacion_caja_id', as: 'liquidacionCaja' });
MovimientoCaja.belongsTo(Sede, { foreignKey: 'sede_id', as: 'sede' });
MovimientoCaja.belongsTo(Usuario, { foreignKey: 'usuario_id', as: 'usuario' });
MovimientoCaja.belongsTo(Encomienda, { foreignKey: 'encomienda_id', as: 'encomienda' });

LiquidacionMotorizado.belongsTo(Motorizado, { foreignKey: 'motorizado_id', as: 'motorizado' });
LiquidacionMotorizado.belongsTo(Sede, { foreignKey: 'sede_id', as: 'sede' });
LiquidacionMotorizado.belongsTo(Usuario, { foreignKey: 'liquidado_por_id', as: 'liquidadoPor' });
LiquidacionMotorizado.hasMany(Encomienda, { foreignKey: 'liquidacion_motorizado_id', as: 'encomiendas' });

PagoConvenio.belongsTo(Convenio, { foreignKey: 'convenio_id', as: 'convenio' });
PagoConvenio.belongsTo(Sede, { foreignKey: 'sede_id', as: 'sede' });
PagoConvenio.belongsTo(Usuario, { foreignKey: 'registrado_por_id', as: 'registradoPor' });
PagoConvenio.hasMany(Encomienda, { foreignKey: 'pago_convenio_id', as: 'encomiendas' });

module.exports = {
  sequelize,
  Sede,
  Rol,
  Convenio,
  Usuario,
  PermisoUsuario,
  Motorizado,
  Cliente,
  ConsultaApiCache,
  TarifaEnvio,
  Encomienda,
  HistorialEstadoEncomienda,
  RegistroLlamada,
  LiquidacionCaja,
  LiquidacionMotorizado,
  PagoConvenio,
  MovimientoCaja,
};
