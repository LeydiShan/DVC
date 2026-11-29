const jwt = require('jsonwebtoken');
const { Usuario, Rol, Sede, Convenio, PermisoUsuario, Motorizado } = require('../models');
const { ROLES } = require('../utils/constants');

/**
 * Verifica el token JWT y adjunta el usuario completo (rol, sede, convenio, permisos) en req.user.
 */
async function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) {
      return res.status(401).json({ ok: false, message: 'Token de autenticación no proporcionado' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const usuario = await Usuario.findByPk(decoded.id, {
      include: [
        { model: Rol, as: 'rol', attributes: ['id', 'nombre', 'slug'] },
        { model: Sede, as: 'sede', attributes: ['id', 'codigo', 'nombre', 'ciudad', 'sector', 'ubigeo'] },
        { model: Convenio, as: 'convenio', attributes: ['id', 'ruc', 'nombre_comercial', 'razon_social'] },
        { model: PermisoUsuario, as: 'permisos' },
        { model: Motorizado, as: 'perfilMotorizado', attributes: ['id', 'tipo_contrato', 'sede_id'] },
      ],
    });

    if (!usuario || usuario.estado !== 'activo') {
      return res.status(401).json({ ok: false, message: 'Usuario inactivo o no autorizado' });
    }

    req.user = usuario;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ ok: false, message: 'Sesión expirada. Vuelva a iniciar sesión.' });
    }
    return res.status(401).json({ ok: false, message: 'Token inválido' });
  }
}

/**
 * Restringe acceso por uno o más slugs de rol.
 */
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    const userRole = req.user?.rol?.slug;
    if (!userRole || !allowedRoles.includes(userRole)) {
      return res.status(403).json({
        ok: false,
        message: 'No cuenta con el rol requerido para ejecutar esta acción',
      });
    }
    next();
  };
}

/**
 * Verifica casillas booleanas en permisos_usuario (SuperAdmin pasa siempre).
 */
function requirePermission(permissionField) {
  return (req, res, next) => {
    if (req.user?.rol?.slug === ROLES.SUPERADMIN) {
      return next();
    }
    const permisos = req.user?.permisos;
    if (!permisos || !permisos[permissionField]) {
      return res.status(403).json({
        ok: false,
        message: `Permiso denegado: requiere ${permissionField}`,
      });
    }
    next();
  };
}

module.exports = {
  authenticateToken,
  authorizeRoles,
  requirePermission,
};
