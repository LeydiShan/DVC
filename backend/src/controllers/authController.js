const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const { Usuario, Rol, Sede, Convenio, PermisoUsuario, Motorizado } = require('../models');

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

module.exports = { login, me, cambiarPassword };
