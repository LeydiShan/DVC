const { TarifaEnvio, Sede, Convenio } = require('../models');

async function listarTarifas(req, res, next) {
  try {
    const where = {};
    if (req.query.categoria) where.categoria = req.query.categoria;
    if (req.query.sede_destino_id) where.sede_destino_id = Number(req.query.sede_destino_id);

    const tarifas = await TarifaEnvio.findAll({
      where,
      include: [
        { model: Sede, as: 'sedeOrigen', attributes: ['id', 'codigo', 'nombre', 'ciudad', 'sector', 'ubigeo'] },
        { model: Sede, as: 'sedeDestino', attributes: ['id', 'codigo', 'nombre', 'ciudad', 'sector', 'ubigeo'] },
      ],
      order: [
        ['categoria', 'ASC'],
        ['sede_destino_id', 'ASC'],
      ],
    });

    return res.json({ ok: true, data: tarifas });
  } catch (error) {
    next(error);
  }
}

async function guardarTarifa(req, res, next) {
  try {
    const {
      sede_origen_id,
      sede_destino_id,
      ubigeo_destino,
      categoria,
      tipo_servicio,
      tarifa_base,
      peso_base_kg,
      tarifa_kg_adicional,
      activo,
    } = req.body;

    if (!sede_origen_id || !sede_destino_id || tarifa_base === undefined) {
      return res.status(400).json({
        ok: false,
        message: 'sede_origen_id, sede_destino_id y tarifa_base son obligatorios',
      });
    }

    const sedeDestino = await Sede.findByPk(sede_destino_id);
    const key = {
      sede_origen_id: Number(sede_origen_id),
      sede_destino_id: Number(sede_destino_id),
      categoria: categoria || 'GENERAL',
      tipo_servicio: tipo_servicio || 'normal',
    };

    const [tarifa, created] = await TarifaEnvio.findOrCreate({
      where: key,
      defaults: {
        ...key,
        ubigeo_destino: ubigeo_destino || sedeDestino?.ubigeo || null,
        tarifa_base: Number(tarifa_base),
        peso_base_kg: Number(peso_base_kg ?? 1.0),
        tarifa_kg_adicional: Number(tarifa_kg_adicional ?? 2.0),
        activo: activo !== undefined ? Boolean(activo) : true,
      },
    });

    if (!created) {
      await tarifa.update({
        ubigeo_destino: ubigeo_destino || sedeDestino?.ubigeo || tarifa.ubigeo_destino,
        tarifa_base: Number(tarifa_base),
        peso_base_kg: Number(peso_base_kg ?? tarifa.peso_base_kg),
        tarifa_kg_adicional: Number(tarifa_kg_adicional ?? tarifa.tarifa_kg_adicional),
        activo: activo !== undefined ? Boolean(activo) : tarifa.activo,
      });
    }

    return res.status(created ? 201 : 200).json({
      ok: true,
      message: created ? 'Tarifa creada' : 'Tarifa actualizada',
      data: tarifa,
    });
  } catch (error) {
    next(error);
  }
}

async function calcularTarifa(req, res, next) {
  try {
    const sedeOrigenId = Number(req.query.sede_origen_id || 1);
    const sedeDestinoId = Number(req.query.sede_destino_id);
    const convenioId = req.query.convenio_id ? Number(req.query.convenio_id) : null;
    const pesoKg = Math.max(0.1, Number(req.query.peso_kg || 1));
    const tipoServicio = req.query.tipo_servicio || 'normal';

    if (!sedeDestinoId) {
      return res.status(400).json({ ok: false, message: 'sede_destino_id es obligatorio' });
    }

    let categoria = 'GENERAL';
    let convenio = null;
    if (convenioId) {
      convenio = await Convenio.findByPk(convenioId);
      if (convenio?.categoria) categoria = convenio.categoria;
    }

    const intentos = [
      { sede_origen_id: sedeOrigenId, sede_destino_id: sedeDestinoId, tipo_servicio: tipoServicio, categoria, activo: true },
      { sede_origen_id: sedeOrigenId, sede_destino_id: sedeDestinoId, tipo_servicio: 'normal', categoria, activo: true },
      { sede_origen_id: 1, sede_destino_id: sedeDestinoId, tipo_servicio: tipoServicio, categoria, activo: true },
      { sede_origen_id: 1, sede_destino_id: sedeDestinoId, tipo_servicio: 'normal', categoria, activo: true },
      { sede_origen_id: 1, sede_destino_id: sedeDestinoId, tipo_servicio: 'normal', categoria: 'GENERAL', activo: true },
    ];

    let tarifaEncontrada = null;
    for (const where of intentos) {
      tarifaEncontrada = await TarifaEnvio.findOne({ where });
      if (tarifaEncontrada) break;
    }

    const sedeDestino = await Sede.findByPk(sedeDestinoId);

    const tarifaBase = tarifaEncontrada
      ? Number(tarifaEncontrada.tarifa_base)
      : Number(convenio?.tarifa_base_envio || 8.0);
    const pesoBase = tarifaEncontrada ? Number(tarifaEncontrada.peso_base_kg) : 1.0;
    const tarifaAdic = tarifaEncontrada ? Number(tarifaEncontrada.tarifa_kg_adicional) : 2.0;

    const excesoKg = Math.max(0, Number((pesoKg - pesoBase).toFixed(2)));
    const montoAdicional = Number((excesoKg * tarifaAdic).toFixed(2));
    const multiplicadorServicio = tipoServicio === 'express' ? 1.25 : 1.0;
    const costoTotal = Number(((tarifaBase + montoAdicional) * multiplicadorServicio).toFixed(2));

    return res.json({
      ok: true,
      data: {
        sede_origen_id: sedeOrigenId,
        sede_destino_id: sedeDestinoId,
        ubigeo_destino: sedeDestino?.ubigeo || null,
        categoria_aplicada: categoria,
        tipo_servicio: tipoServicio,
        peso_kg: pesoKg,
        peso_base_kg: pesoBase,
        tarifa_base: tarifaBase,
        exceso_kg: excesoKg,
        tarifa_kg_adicional: tarifaAdic,
        monto_adicional: montoAdicional,
        costo_envio_calculado: costoTotal,
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { listarTarifas, guardarTarifa, calcularTarifa };
