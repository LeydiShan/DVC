const { Sede } = require('../models');

async function listarSedes(req, res, next) {
  try {
    const { ciudad, estado } = req.query;
    const where = {};
    if (ciudad) where.ciudad = ciudad;
    if (estado) where.estado = estado;

    const sedes = await Sede.findAll({
      where,
      order: [
        ['es_sede_principal', 'DESC'],
        ['ciudad', 'ASC'],
        ['sector', 'ASC'],
      ],
    });

    return res.json({ ok: true, data: sedes });
  } catch (error) {
    next(error);
  }
}

async function crearSede(req, res, next) {
  try {
    const { codigo, nombre, ciudad, sector, ubigeo, zona_cobertura, es_sede_principal, direccion, telefono } =
      req.body;

    if (!codigo || !nombre || !ciudad || !ubigeo) {
      return res.status(400).json({
        ok: false,
        message: 'codigo, nombre, ciudad y ubigeo son obligatorios',
      });
    }

    const sede = await Sede.create({
      codigo,
      nombre,
      ciudad,
      sector: sector ?? null,
      ubigeo,
      zona_cobertura,
      es_sede_principal: Boolean(es_sede_principal),
      direccion,
      telefono,
    });

    return res.status(201).json({ ok: true, message: 'Sede creada', data: sede });
  } catch (error) {
    next(error);
  }
}

async function actualizarSede(req, res, next) {
  try {
    const sede = await Sede.findByPk(req.params.id);
    if (!sede) {
      return res.status(404).json({ ok: false, message: 'Sede no encontrada' });
    }

    await sede.update(req.body);
    return res.json({ ok: true, message: 'Sede actualizada', data: sede });
  } catch (error) {
    next(error);
  }
}

module.exports = { listarSedes, crearSede, actualizarSede };
