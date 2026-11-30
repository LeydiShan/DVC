const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const { sequelize, Usuario, Rol, Sede, Convenio, PermisoUsuario, Motorizado } = require('../models');
const { ROLES, PERMISOS_CAMPOS } = require('../utils/constants');

function signToken(usuario) {
  return jwt.sign(
    {
      id: usuario.id,
      rol: usuario.rol?.slug,
      sede_id: usuario.sede_id,
      convenio_id: usuario.convenio_id,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '12h' }
  );
}

async function login(req, res, next) {
  try {
    const { identificador, email, dni, password } = req.body;
    const loginKey = (identificador || email || dni || '').trim();

    if (!loginKey || !password) {
      return res.status(400).json({
        ok: false,
        message: 'Debe ingresar correo o DNI y su contraseña',
      });
    }

    const usuario = await Usuario.scope('withPassword').findOne({
      where: {
        [Op.or]: [{ email: loginKey }, { dni: loginKey }],
      },
      include: [
        { model: Rol, as: 'rol', attributes: ['id', 'nombre', 'slug'] },
        { model: Sede, as: 'sede', attributes: ['id', 'codigo', 'nombre', 'ciudad', 'sector', 'ubigeo'] },
        { model: Convenio, as: 'convenio', attributes: ['id', 'ruc', 'nombre_comercial', 'razon_social'] },
        { model: PermisoUsuario, as: 'permisos' },
        { model: Motorizado, as: 'perfilMotorizado', attributes: ['id', 'tipo_contrato', 'sede_id'] },
      ],
    });

    if (!usuario) {
      return res.status(401).json({ ok: false, message: 'Credenciales inválidas' });
    }

    if (usuario.estado !== 'activo') {
      return res.status(403).json({ ok: false, message: `Usuario en estado ${usuario.estado}` });
    }

    const passwordValida = await bcrypt.compare(password, usuario.password_hash);
    if (!passwordValida) {
      return res.status(401).json({ ok: false, message: 'Credenciales inválidas' });
    }

    await usuario.update({ ultimo_acceso: new Date() });

    const token = signToken(usuario);
    const userJson = usuario.toJSON();
    delete userJson.password_hash;

    return res.json({
      ok: true,
      message: 'Inicio de sesión exitoso',
      token,
      usuario: userJson,
    });
  } catch (error) {
    next(error);
  }
}

async function me(req, res) {
  return res.json({
    ok: true,
    usuario: req.user,
  });
}

async function cambiarPassword(req, res, next) {
  try {
    const { password_actual, password_nueva } = req.body;
    if (!password_actual || !password_nueva || password_nueva.length < 8) {
      return res.status(400).json({
        ok: false,
        message: 'Ingrese su contraseña actual y una nueva contraseña de al menos 8 caracteres',
      });
    }

    const usuario = await Usuario.scope('withPassword').findByPk(req.user.id);
    const valida = await bcrypt.compare(password_actual, usuario.password_hash);
    if (!valida) {
      return res.status(400).json({ ok: false, message: 'La contraseña actual es incorrecta' });
    }

    const password_hash = await bcrypt.hash(password_nueva, 10);
    await usuario.update({ password_hash });

    return res.json({ ok: true, message: 'Contraseña actualizada correctamente' });
  } catch (error) {
    next(error);
  }
}

async function registerCliente(req, res, next) {
  const t = await sequelize.transaction();
  try {
    const { dni, nombres, apellidos, email, telefono, password, sede_id } = req.body;

    const dniClean = String(dni || '').trim();
    const nombresClean = String(nombres || '').trim();
    const apellidosClean = String(apellidos || '').trim();
    const emailClean = String(email || '').trim().toLowerCase();
    const telefonoClean = String(telefono || '').trim();

    if (!dniClean || !/^\d{8}$/.test(dniClean)) {
      await t.rollback();
      return res.status(400).json({ ok: false, message: 'Ingrese un DNI válido de 8 dígitos' });
    }
    if (!nombresClean || !apellidosClean || !emailClean || !password || password.length < 6) {
      await t.rollback();
      return res.status(400).json({
        ok: false,
        message: 'Complete nombres, apellidos, correo y una contraseña de al menos 6 caracteres',
      });
    }

    const existente = await Usuario.findOne({
      where: { [Op.or]: [{ email: emailClean }, { dni: dniClean }] },
      transaction: t,
    });
    if (existente) {
      await t.rollback();
      return res.status(400).json({
        ok: false,
        message:
          existente.email === emailClean
            ? 'Ya existe una cuenta registrada con ese correo electrónico'
            : 'Ya existe una cuenta registrada con ese DNI',
      });
    }

    const rolCliente = await Rol.findOne({
      where: { slug: ROLES.CLIENTE },
      transaction: t,
    });
    if (!rolCliente) {
      await t.rollback();
      return res.status(500).json({
        ok: false,
        message: 'Rol cliente no configurado en la base de datos',
      });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const usuario = await Usuario.create(
      {
        rol_id: rolCliente.id,
        sede_id: sede_id ? Number(sede_id) : 1,
        convenio_id: null,
        dni: dniClean,
        nombres: nombresClean,
        apellidos: apellidosClean,
        email: emailClean,
        telefono: telefonoClean || null,
        password_hash,
        estado: 'activo',
        ultimo_acceso: new Date(),
      },
      { transaction: t }
    );

    const permisosData = {};
    for (const field of PERMISOS_CAMPOS) permisosData[field] = false;
    permisosData.puede_crear_encomienda = true;

    await PermisoUsuario.create({ usuario_id: usuario.id, ...permisosData }, { transaction: t });

    await t.commit();

    const completo = await Usuario.findByPk(usuario.id, {
      include: [
        { model: Rol, as: 'rol', attributes: ['id', 'nombre', 'slug'] },
        { model: Sede, as: 'sede', attributes: ['id', 'codigo', 'nombre', 'ciudad', 'sector', 'ubigeo'] },
        { model: PermisoUsuario, as: 'permisos' },
      ],
    });

    const token = signToken(completo);
    return res.status(201).json({
      ok: true,
      message: 'Registro exitoso. Bienvenido a Dely Veloz Express.',
      token,
      usuario: completo,
    });
  } catch (error) {
    await t.rollback();
    next(error);
  }
}

module.exports = { login, registerCliente, me, cambiarPassword };
