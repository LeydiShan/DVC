const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Sede = sequelize.define(
  'sedes',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    codigo: { type: DataTypes.STRING(20), allowNull: false, unique: true },
    nombre: { type: DataTypes.STRING(100), allowNull: false },
    ciudad: { type: DataTypes.STRING(60), allowNull: false },
    sector: { type: DataTypes.TINYINT.UNSIGNED, allowNull: true },
    ubigeo: { type: DataTypes.CHAR(6), allowNull: false },
    zona_cobertura: { type: DataTypes.STRING(255), allowNull: true },
    es_sede_principal: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    direccion: { type: DataTypes.STRING(200), allowNull: true },
    telefono: { type: DataTypes.STRING(20), allowNull: true },
    estado: { type: DataTypes.ENUM('activo', 'inactivo'), allowNull: false, defaultValue: 'activo' },
  },
  { tableName: 'sedes' }
);

const Rol = sequelize.define(
  'roles',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    nombre: { type: DataTypes.STRING(50), allowNull: false, unique: true },
    slug: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    descripcion: { type: DataTypes.STRING(255), allowNull: true },
    estado: { type: DataTypes.ENUM('activo', 'inactivo'), allowNull: false, defaultValue: 'activo' },
  },
  { tableName: 'roles' }
);

const Convenio = sequelize.define(
  'convenios',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    ruc: { type: DataTypes.CHAR(11), allowNull: false, unique: true },
    razon_social: { type: DataTypes.STRING(150), allowNull: false },
    nombre_comercial: { type: DataTypes.STRING(150), allowNull: false },
    direccion_fiscal: { type: DataTypes.STRING(255), allowNull: true },
    ubigeo: { type: DataTypes.CHAR(6), allowNull: true },
    telefono: { type: DataTypes.STRING(20), allowNull: true },
    email: { type: DataTypes.STRING(120), allowNull: true },
    contacto_nombre: { type: DataTypes.STRING(120), allowNull: true },
    contacto_telefono: { type: DataTypes.STRING(20), allowNull: true },
    sede_origen_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    categoria: {
      type: DataTypes.ENUM('A', 'B', 'C'),
      allowNull: false,
      defaultValue: 'C',
    },
    tarifa_base_envio: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 8.0 },
    porcentaje_comision_agencia: { type: DataTypes.DECIMAL(5, 2), allowNull: false, defaultValue: 0.0 },
    modalidad_pago: {
      type: DataTypes.ENUM('contraentrega', 'prepago', 'credito_semanal', 'mensual'),
      allowNull: false,
      defaultValue: 'contraentrega',
    },
    banco: { type: DataTypes.STRING(60), allowNull: true },
    numero_cuenta: { type: DataTypes.STRING(40), allowNull: true },
    cci: { type: DataTypes.STRING(30), allowNull: true },
    estado: {
      type: DataTypes.ENUM('pendiente', 'activo', 'inactivo', 'suspendido'),
      allowNull: false,
      defaultValue: 'activo',
    },
  },
  { tableName: 'convenios' }
);

const Usuario = sequelize.define(
  'usuarios',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    rol_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    sede_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    convenio_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    dni: { type: DataTypes.CHAR(8), allowNull: false, unique: true },
    nombres: { type: DataTypes.STRING(100), allowNull: false },
    apellidos: { type: DataTypes.STRING(100), allowNull: false },
    email: { type: DataTypes.STRING(120), allowNull: false, unique: true },
    telefono: { type: DataTypes.STRING(20), allowNull: true },
    password_hash: { type: DataTypes.STRING(255), allowNull: false },
    ultimo_acceso: { type: DataTypes.DATE, allowNull: true },
    estado: {
      type: DataTypes.ENUM('activo', 'inactivo', 'suspendido'),
      allowNull: false,
      defaultValue: 'activo',
    },
  },
  {
    tableName: 'usuarios',
    defaultScope: {
      attributes: { exclude: ['password_hash'] },
    },
    scopes: {
      withPassword: { attributes: {} },
    },
  }
);

const PermisoUsuario = sequelize.define(
  'permisos_usuario',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    usuario_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, unique: true },
    puede_ver_dashboard: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    puede_crear_encomienda: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    puede_editar_encomienda: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    puede_anular_encomienda: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    puede_asignar_motorizado: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    puede_cambiar_estado_entrega: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    puede_gestionar_convenios: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    puede_gestionar_motorizados: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    puede_abrir_cerrar_caja: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    puede_registrar_pagos_convenio: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    puede_liquidar_motorizados: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    puede_consultar_reniec_sunat: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    puede_ver_reportes: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    puede_gestionar_usuarios: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    puede_configurar_sedes: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  { tableName: 'permisos_usuario' }
);

module.exports = { Sede, Rol, Convenio, Usuario, PermisoUsuario };
