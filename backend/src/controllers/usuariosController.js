const bcrypt = require('bcryptjs');
const { sequelize, Usuario, Rol, Sede, Convenio, PermisoUsuario, Motorizado } = require('../models');
const { ROLES, PERMISOS_CAMPOS, TIPOS_CONTRATO_MOTORIZADO } = require('../utils/constants');

function buildPermisosDefaults(rolSlug, customPermisos = {}) {
  const base = {};
  for (const field of PERMISOS_CAMPOS) {
    base[field] = false;
  }

  if (rolSlug === ROLES.SUPERADMIN) {
    for (const field of PERMISOS_CAMPOS) base[field] = true;
  } else if (rolSlug === ROLES.ADMIN_CENTRAL) {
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
  } else if (rolSlug === ROLES.CAJA) {
    Object.assign(base, {
      puede_ver_dashboard: true,
      puede_crear_encomienda: true,
      puede_abrir_cerrar_caja: true,
      puede_registrar_pagos_convenio: true,
      puede_liquidar_motorizados: true,
      puede_consultar_reniec_sunat: true,
      puede_ver_reportes: true,
    });
  } else if (rolSlug === ROLES.MOTORIZADO) {
    Object.assign(base, {
      puede_cambiar_estado_entrega: true,
    });
  } else if (rolSlug === ROLES.CONVENIO) {
    Object.assign(base, {
      puede_ver_dashboard: true,
      puede_crear_encomienda: true,
      puede_consultar_reniec_sunat: true,
    });
  } else if (rolSlug === ROLES.CLIENTE) {
    Object.assign(base, {
      puede_crear_encomienda: true,
    });
  }

  for (const field of PERMISOS_CAMPOS) {
    if (typeof customPermisos[field] === 'boolean') {
      base[field] = customPermisos[field];
    }
  }
  return base;
}

async function listarUsuarios(req, res, next) {
  try {
    const usuarios = await Usuario.findAll({
      include: [
        { model: Rol, as: 'rol', attributes: ['id', 'nombre', 'slug'] },
        { model: Sede, as: 'sede', attributes: ['id', 'codigo', 'nombre', 'ciudad', 'sector'] },
        { model: Convenio, as: 'convenio', attributes: ['id', 'ruc', 'nombre_comercial'] },
        { model: PermisoUsuario, as: 'permisos' },
        { model: Motorizado, as: 'perfilMotorizado' },
      ],
      order: [['id', 'DESC']],
    });
    return res.json({ ok: true, data: usuarios });
  } catch (error) {
    next(error);
  }
}

async function listarRoles(req, res, next) {
  try {
    const roles = await Rol.findAll({ order: [['id', 'ASC']] });
    return res.json({ ok: true, data: roles });
  } catch (error) {
    next(error);
  }
}

async function crearUsuario(req, res, next) {
  const t = await sequelize.transaction();
  try {
    const {
      rol_id,
      sede_id,
      convenio_id,
      dni,
      nombres,
      apellidos,
      email,
      telefono,
      password,
      permisos,
      motorizado,
    } = req.body;

    if (!rol_id || !dni || !nombres || !apellidos || !email || !password) {
      await t.rollback();
      return res.status(400).json({
        ok: false,
        message: 'rol_id, dni, nombres, apellidos, email y password son obligatorios',
      });
    }

    const rol = await Rol.findByPk(rol_id, { transaction: t });
    if (!rol) {
      await t.rollback();
      return res.status(404).json({ ok: false, message: 'Rol no encontrado' });
    }

    if (rol.slug === ROLES.CONVENIO && !convenio_id) {
      await t.rollback();
      return res.status(400).json({
        ok: false,
        message: 'Los usuarios con rol Convenio deben estar vinculados a un convenio_id',
      });
    }

    const password_hash = await bcrypt.hash(password, 10);

    const usuario = await Usuario.create(
      {
        rol_id,
        sede_id: sede_id || null,
        convenio_id: rol.slug === ROLES.CONVENIO ? convenio_id : null,
        dni,
        nombres,
        apellidos,
        email,
        telefono,
        password_hash,
      },
      { transaction: t }
    );

    const permisosData = buildPermisosDefaults(rol.slug, permisos);
    await PermisoUsuario.create({ usuario_id: usuario.id, ...permisosData }, { transaction: t });

    if (rol.slug === ROLES.MOTORIZADO) {
      const tipoContrato =
        motorizado?.tipo_contrato || TIPOS_CONTRATO_MOTORIZADO.COMISION_70_30;
      const esSueldoFijo = tipoContrato === TIPOS_CONTRATO_MOTORIZADO.SUELDO_FIJO;

      await Motorizado.create(
        {
          usuario_id: usuario.id,
          sede_id: motorizado?.sede_id || sede_id || 1,
          tipo_contrato: tipoContrato,
          sueldo_base: esSueldoFijo ? Number(motorizado?.sueldo_base || 0) : 0,
          porcentaje_motorizado: esSueldoFijo ? 0.0 : 70.0,
          porcentaje_empresa: esSueldoFijo ? 100.0 : 30.0,
          placa_vehiculo: motorizado?.placa_vehiculo || null,
          tipo_vehiculo: motorizado?.tipo_vehiculo || 'moto',
          licencia_conducir: motorizado?.licencia_conducir || null,
        },
        { transaction: t }
      );
    }

    await t.commit();

    const creado = await Usuario.findByPk(usuario.id, {
      include: [
        { model: Rol, as: 'rol', attributes: ['id', 'nombre', 'slug'] },
        { model: Sede, as: 'sede' },
        { model: Convenio, as: 'convenio' },
        { model: PermisoUsuario, as: 'permisos' },
        { model: Motorizado, as: 'perfilMotorizado' },
      ],
    });

    return res.status(201).json({ ok: true, message: 'Usuario creado', data: creado });
  } catch (error) {
    await t.rollback();
    next(error);
  }
}

async function actualizarPermisosUsuario(req, res, next) {
  try {
    const usuarioId = Number(req.params.id);
    const permisosRow = await PermisoUsuario.findOne({ where: { usuario_id: usuarioId } });
    if (!permisosRow) {
      return res.status(404).json({ ok: false, message: 'Permisos de usuario no encontrados' });
    }

    const updates = {};
    for (const field of PERMISOS_CAMPOS) {
      if (typeof req.body[field] === 'boolean') {
        updates[field] = req.body[field];
      }
    }

    await permisosRow.update(updates);
    return res.json({
      ok: true,
      message: 'Permisos actualizados correctamente',
      data: permisosRow,
    });
  } catch (error) {
    next(error);
  }
}

async function actualizarUsuario(req, res, next) {
  const t = await sequelize.transaction();
  try {
    const usuario = await Usuario.findByPk(req.params.id, { transaction: t });
    if (!usuario) {
      await t.rollback();
      return res.status(404).json({ ok: false, message: 'Usuario no encontrado' });
    }

    const { rol_id, sede_id, convenio_id, nombres, apellidos, email, telefono, estado, password } =
      req.body;

    const updates = {};
    if (rol_id !== undefined) updates.rol_id = rol_id;
    if (sede_id !== undefined) updates.sede_id = sede_id || null;
    if (convenio_id !== undefined) updates.convenio_id = convenio_id || null;
    if (nombres !== undefined) updates.nombres = nombres;
    if (apellidos !== undefined) updates.apellidos = apellidos;
    if (email !== undefined) updates.email = email;
    if (telefono !== undefined) updates.telefono = telefono;
    if (estado !== undefined) updates.estado = estado;
    if (password && password.length >= 8) {
      updates.password_hash = await bcrypt.hash(password, 10);
    }

    await usuario.update(updates, { transaction: t });
    await t.commit();

    const actualizado = await Usuario.findByPk(usuario.id, {
      include: [
        { model: Rol, as: 'rol', attributes: ['id', 'nombre', 'slug'] },
        { model: Sede, as: 'sede', attributes: ['id', 'codigo', 'nombre', 'ciudad', 'sector'] },
        { model: Convenio, as: 'convenio', attributes: ['id', 'ruc', 'nombre_comercial'] },
        { model: PermisoUsuario, as: 'permisos' },
        { model: Motorizado, as: 'perfilMotorizado' },
      ],
    });

    return res.json({ ok: true, message: 'Usuario actualizado', data: actualizado });
  } catch (error) {
    await t.rollback();
    next(error);
  }
}

async function listarMotorizados(req, res, next) {
  try {
    const where = {};
    if (req.query.sede_id) where.sede_id = Number(req.query.sede_id);
    if (req.query.estado) where.estado = req.query.estado;

    const motorizados = await Motorizado.findAll({
      where,
      include: [
        { model: Usuario, as: 'usuario', attributes: ['id', 'dni', 'nombres', 'apellidos', 'telefono', 'email', 'estado'] },
        { model: Sede, as: 'sede', attributes: ['id', 'codigo', 'nombre', 'ciudad', 'sector'] },
      ],
      order: [['id', 'DESC']],
    });

    return res.json({ ok: true, data: motorizados });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listarUsuarios,
  listarRoles,
  crearUsuario,
  actualizarUsuario,
  actualizarPermisosUsuario,
  listarMotorizados,
};
