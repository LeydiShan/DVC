const { Convenio, Sede, Encomienda } = require('../models');
const { ROLES } = require('../utils/constants');

async function listarConvenios(req, res, next) {
  try {
    const where = {};
    if (req.user.rol.slug === ROLES.CONVENIO) {
      where.id = req.user.convenio_id;
    } else {
      if (req.query.estado) where.estado = req.query.estado;
      if (req.query.categoria) where.categoria = req.query.categoria;
    }

    const convenios = await Convenio.findAll({
      where,
      include: [{ model: Sede, as: 'sedeOrigen', attributes: ['id', 'codigo', 'nombre', 'ciudad', 'sector', 'ubigeo'] }],
      order: [['nombre_comercial', 'ASC']],
    });

    const ordenEstado = { pendiente: 0, activo: 1, suspendido: 2, inactivo: 3 };
    convenios.sort((a, b) => (ordenEstado[a.estado] ?? 9) - (ordenEstado[b.estado] ?? 9));

    return res.json({ ok: true, data: convenios });
  } catch (error) {
    next(error);
  }
}

async function obtenerConvenio(req, res, next) {
  try {
    const requestedId = Number(req.params.id);
    if (req.user.rol.slug === ROLES.CONVENIO && req.user.convenio_id !== requestedId) {
      return res.status(403).json({
        ok: false,
        message: 'Acceso denegado: solo puede visualizar la información de su propio convenio',
      });
    }

    const convenio = await Convenio.findByPk(requestedId, {
      include: [{ model: Sede, as: 'sedeOrigen', attributes: ['id', 'codigo', 'nombre', 'ciudad', 'sector', 'ubigeo'] }],
    });

    if (!convenio) {
      return res.status(404).json({ ok: false, message: 'Convenio no encontrado' });
    }

    return res.json({ ok: true, data: convenio });
  } catch (error) {
    next(error);
  }
}

async function crearConvenio(req, res, next) {
  try {
    const {
      ruc,
      razon_social,
      nombre_comercial,
      direccion_fiscal,
      ubigeo,
      telefono,
      email,
      contacto_nombre,
      contacto_telefono,
      sede_origen_id,
      categoria,
      tarifa_base_envio,
      porcentaje_comision_agencia,
      modalidad_pago,
      banco,
      numero_cuenta,
      cci,
    } = req.body;

    if (!ruc || !razon_social || !nombre_comercial || !sede_origen_id) {
      return res.status(400).json({
        ok: false,
        message: 'ruc, razon_social, nombre_comercial y sede_origen_id son obligatorios',
      });
    }

    const cat = ['A', 'B', 'C'].includes(categoria) ? categoria : 'C';
    const defaultTarifaPorCat = cat === 'A' ? 5.5 : cat === 'B' ? 6.5 : 7.5;

    const convenio = await Convenio.create({
      ruc: ruc.trim(),
      razon_social: razon_social.trim(),
      nombre_comercial: nombre_comercial.trim(),
      direccion_fiscal,
      ubigeo,
      telefono,
      email,
      contacto_nombre,
      contacto_telefono,
      sede_origen_id: Number(sede_origen_id),
      categoria: cat,
      tarifa_base_envio: tarifa_base_envio ?? defaultTarifaPorCat,
      porcentaje_comision_agencia: porcentaje_comision_agencia ?? 0.0,
      modalidad_pago: modalidad_pago || 'contraentrega',
      banco,
      numero_cuenta,
      cci,
    });

    const creado = await Convenio.findByPk(convenio.id, {
      include: [{ model: Sede, as: 'sedeOrigen', attributes: ['id', 'codigo', 'nombre', 'ciudad', 'sector', 'ubigeo'] }],
    });

    return res.status(201).json({ ok: true, message: 'Convenio registrado', data: creado });
  } catch (error) {
    next(error);
  }
}

async function actualizarConvenio(req, res, next) {
  try {
    const convenio = await Convenio.findByPk(req.params.id);
    if (!convenio) {
      return res.status(404).json({ ok: false, message: 'Convenio no encontrado' });
    }

    await convenio.update(req.body);
    const actualizado = await Convenio.findByPk(convenio.id, {
      include: [{ model: Sede, as: 'sedeOrigen', attributes: ['id', 'codigo', 'nombre', 'ciudad', 'sector', 'ubigeo'] }],
    });

    return res.json({ ok: true, message: 'Convenio actualizado', data: actualizado });
  } catch (error) {
    next(error);
  }
}

async function eliminarConvenio(req, res, next) {
  try {
    const convenio = await Convenio.findByPk(req.params.id);
    if (!convenio) {
      return res.status(404).json({ ok: false, message: 'Convenio no encontrado' });
    }

    const totalEnvios = await Encomienda.count({ where: { convenio_id: convenio.id } });
    if (totalEnvios > 0) {
      await convenio.update({ estado: 'inactivo' });
      return res.json({
        ok: true,
        message: 'El convenio tiene historial de envíos; se desactivó (estado: inactivo)',
      });
    }

    await convenio.destroy();
    return res.json({ ok: true, message: 'Convenio eliminado correctamente' });
  } catch (error) {
    next(error);
  }
}

async function aprobarConvenio(req, res, next) {
  try {
    const convenio = await Convenio.findByPk(req.params.id);
    if (!convenio) {
      return res.status(404).json({ ok: false, message: 'Convenio no encontrado' });
    }

    const cat = ['A', 'B', 'C'].includes(req.body?.categoria) ? req.body.categoria : convenio.categoria;
    const defaultTarifa = cat === 'A' ? 5.5 : cat === 'B' ? 6.5 : 7.5;

    await convenio.update({
      estado: 'activo',
      categoria: cat,
      tarifa_base_envio:
        req.body?.tarifa_base_envio !== undefined ? Number(req.body.tarifa_base_envio) : convenio.tarifa_base_envio || defaultTarifa,
      ...(req.body?.ruc ? { ruc: String(req.body.ruc).trim() } : {}),
      ...(req.body?.sede_origen_id ? { sede_origen_id: Number(req.body.sede_origen_id) } : {}),
    });

    const actualizado = await Convenio.findByPk(convenio.id, {
      include: [{ model: Sede, as: 'sedeOrigen', attributes: ['id', 'codigo', 'nombre', 'ciudad', 'sector', 'ubigeo'] }],
    });

    return res.json({ ok: true, message: 'Convenio aprobado y activado', data: actualizado });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listarConvenios,
  obtenerConvenio,
  crearConvenio,
  actualizarConvenio,
  aprobarConvenio,
  eliminarConvenio,
};
