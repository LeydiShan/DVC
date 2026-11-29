const { Op } = require('sequelize');
const {
  sequelize,
  LiquidacionCaja,
  MovimientoCaja,
  LiquidacionMotorizado,
  PagoConvenio,
  Motorizado,
  Convenio,
  Encomienda,
  Sede,
  Usuario,
} = require('../models');
const { ROLES, TIPOS_CONTRATO_MOTORIZADO } = require('../utils/constants');

async function abrirCaja(req, res, next) {
  try {
    const sede_id = req.body.sede_id || req.user.sede_id;
    const fecha_arqueo = req.body.fecha_arqueo || new Date().toISOString().slice(0, 10);
    const monto_apertura = Number(req.body.monto_apertura || 0);

    if (!sede_id) {
      return res.status(400).json({ ok: false, message: 'sede_id es obligatorio para abrir caja' });
    }

    const existente = await LiquidacionCaja.findOne({
      where: { sede_id, usuario_caja_id: req.user.id, fecha_arqueo },
    });

    if (existente) {
      return res.status(400).json({
        ok: false,
        message: 'Ya existe un arqueo de caja abierto/registrado para este usuario, sede y fecha',
      });
    }

    const caja = await LiquidacionCaja.create({
      sede_id,
      usuario_caja_id: req.user.id,
      fecha_arqueo,
      monto_apertura,
      saldo_esperado_efectivo: monto_apertura,
      estado: 'abierta',
    });

    return res.status(201).json({ ok: true, message: 'Caja abierta correctamente', data: caja });
  } catch (error) {
    next(error);
  }
}

async function registrarMovimientoCaja(req, res, next) {
  const t = await sequelize.transaction();
  try {
    const caja = await LiquidacionCaja.findByPk(req.params.id, { transaction: t });
    if (!caja || caja.estado !== 'abierta') {
      await t.rollback();
      return res.status(400).json({ ok: false, message: 'La caja no existe o ya se encuentra cerrada' });
    }

    const { tipo_movimiento, categoria, metodo_pago, monto, concepto, referencia_operacion, encomienda_id } =
      req.body;
    const valor = Number(monto);
    if (!tipo_movimiento || !categoria || !concepto || !(valor > 0)) {
      await t.rollback();
      return res.status(400).json({ ok: false, message: 'Datos de movimiento inválidos' });
    }

    const movimiento = await MovimientoCaja.create(
      {
        liquidacion_caja_id: caja.id,
        sede_id: caja.sede_id,
        usuario_id: req.user.id,
        encomienda_id: encomienda_id || null,
        tipo_movimiento,
        categoria,
        metodo_pago: metodo_pago || 'efectivo',
        monto: valor,
        concepto,
        referencia_operacion: referencia_operacion || null,
      },
      { transaction: t }
    );

    let ingEfectivo = Number(caja.total_ingresos_efectivo);
    let ingDigital = Number(caja.total_ingresos_digital);
    let egresos = Number(caja.total_egresos);

    if (tipo_movimiento === 'ingreso') {
      if ((metodo_pago || 'efectivo') === 'efectivo') ingEfectivo += valor;
      else ingDigital += valor;
    } else {
      egresos += valor;
    }

    const saldoEsperado = Number(caja.monto_apertura) + ingEfectivo - egresos;

    await caja.update(
      {
        total_ingresos_efectivo: ingEfectivo,
        total_ingresos_digital: ingDigital,
        total_egresos: egresos,
        saldo_esperado_efectivo: saldoEsperado,
      },
      { transaction: t }
    );

    await t.commit();
    return res.status(201).json({ ok: true, message: 'Movimiento registrado', data: movimiento });
  } catch (error) {
    await t.rollback();
    next(error);
  }
}

async function cerrarCaja(req, res, next) {
  try {
    const caja = await LiquidacionCaja.findByPk(req.params.id);
    if (!caja || caja.estado !== 'abierta') {
      return res.status(400).json({ ok: false, message: 'La caja no existe o ya fue cerrada' });
    }

    const saldoReal = Number(req.body.saldo_real_contado ?? caja.saldo_esperado_efectivo);
    const diferencia = Number((saldoReal - Number(caja.saldo_esperado_efectivo)).toFixed(2));

    await caja.update({
      saldo_real_contado: saldoReal,
      diferencia,
      estado: diferencia === 0 ? 'cerrada' : 'observada',
      observaciones: req.body.observaciones || caja.observaciones,
      fecha_cierre: new Date(),
      cerrado_por_id: req.user.id,
    });

    return res.json({ ok: true, message: 'Arqueo de caja cerrado', data: caja });
  } catch (error) {
    next(error);
  }
}

async function listarCajas(req, res, next) {
  try {
    const cajas = await LiquidacionCaja.findAll({
      include: [
        { model: Sede, as: 'sede', attributes: ['id', 'codigo', 'nombre'] },
        { model: Usuario, as: 'cajero', attributes: ['id', 'nombres', 'apellidos'] },
      ],
      order: [['fecha_arqueo', 'DESC'], ['id', 'DESC']],
    });
    return res.json({ ok: true, data: cajas });
  } catch (error) {
    next(error);
  }
}

/**
 * Regla 7: Liquidación Mixta
 * - sueldo_fijo: 100% empresa / 0% motorizado sobre envíos
 * - comision_70_30: 70% motorizado / 30% empresa sobre costo_envio
 */
async function calcularLiquidacionMotorizado(req, res, next) {
  const t = await sequelize.transaction();
  try {
    const { motorizado_id, fecha_inicio, fecha_fin, observaciones } = req.body;
    if (!motorizado_id || !fecha_inicio || !fecha_fin) {
      await t.rollback();
      return res.status(400).json({
        ok: false,
        message: 'motorizado_id, fecha_inicio y fecha_fin son obligatorios',
      });
    }

    const motorizado = await Motorizado.findByPk(motorizado_id, { transaction: t });
    if (!motorizado) {
      await t.rollback();
      return res.status(404).json({ ok: false, message: 'Motorizado no encontrado' });
    }

    const encomiendas = await Encomienda.findAll({
      where: {
        motorizado_id: motorizado.id,
        estado_actual: 'entregado',
        liquidacion_motorizado_id: null,
        fecha_entrega_real: {
          [Op.between]: [`${fecha_inicio} 00:00:00`, `${fecha_fin} 23:59:59`],
        },
      },
      transaction: t,
    });

    const totalEnvios = encomiendas.reduce((sum, e) => sum + Number(e.costo_envio), 0);
    const totalCod = encomiendas.reduce((sum, e) => sum + Number(e.monto_cobrar_cod), 0);

    const esSueldoFijo = motorizado.tipo_contrato === TIPOS_CONTRATO_MOTORIZADO.SUELDO_FIJO;
    const montoMotorizado = esSueldoFijo ? 0.0 : Number((totalEnvios * 0.7).toFixed(2));
    const montoEmpresa = esSueldoFijo
      ? Number(totalEnvios.toFixed(2))
      : Number((totalEnvios - montoMotorizado).toFixed(2));

    const codigo = `LIQ-MOT-${Date.now()}`;
    const liquidacion = await LiquidacionMotorizado.create(
      {
        codigo_liquidacion: codigo,
        motorizado_id: motorizado.id,
        sede_id: motorizado.sede_id,
        tipo_contrato_aplicado: motorizado.tipo_contrato,
        fecha_inicio,
        fecha_fin,
        cantidad_entregas: encomiendas.length,
        total_costo_envios: totalEnvios.toFixed(2),
        total_cod_recaudado: totalCod.toFixed(2),
        monto_motorizado: montoMotorizado,
        monto_empresa: montoEmpresa,
        estado: 'borrador',
        observaciones: observaciones || null,
        liquidado_por_id: req.user.id,
      },
      { transaction: t }
    );

    if (encomiendas.length > 0) {
      await Encomienda.update(
        { liquidacion_motorizado_id: liquidacion.id },
        { where: { id: encomiendas.map((e) => e.id) }, transaction: t }
      );
    }

    await t.commit();
    return res.status(201).json({
      ok: true,
      message: 'Liquidación de motorizado calculada',
      data: liquidacion,
    });
  } catch (error) {
    await t.rollback();
    next(error);
  }
}

async function listarLiquidacionesMotorizados(req, res, next) {
  try {
    const where = {};
    if (req.user.rol.slug === ROLES.MOTORIZADO) {
      where.motorizado_id = req.user.perfilMotorizado?.id || -1;
    }
    const lista = await LiquidacionMotorizado.findAll({
      where,
      include: [
        {
          model: Motorizado,
          as: 'motorizado',
          include: [{ model: Usuario, as: 'usuario', attributes: ['id', 'nombres', 'apellidos'] }],
        },
        { model: Sede, as: 'sede', attributes: ['id', 'codigo', 'nombre'] },
      ],
      order: [['id', 'DESC']],
    });
    return res.json({ ok: true, data: lista });
  } catch (error) {
    next(error);
  }
}

async function generarReciboPagoConvenio(req, res, next) {
  const t = await sequelize.transaction();
  try {
    const { convenio_id, sede_id, fecha_inicio_periodo, fecha_fin_periodo, metodo_pago, numero_operacion, observaciones } =
      req.body;

    if (!convenio_id || !fecha_inicio_periodo || !fecha_fin_periodo) {
      await t.rollback();
      return res.status(400).json({
        ok: false,
        message: 'convenio_id, fecha_inicio_periodo y fecha_fin_periodo son obligatorios',
      });
    }

    const convenio = await Convenio.findByPk(convenio_id, { transaction: t });
    if (!convenio) {
      await t.rollback();
      return res.status(404).json({ ok: false, message: 'Convenio no encontrado' });
    }

    const encomiendas = await Encomienda.findAll({
      where: {
        convenio_id: convenio.id,
        estado_actual: 'entregado',
        pago_convenio_id: null,
        fecha_entrega_real: {
          [Op.between]: [`${fecha_inicio_periodo} 00:00:00`, `${fecha_fin_periodo} 23:59:59`],
        },
      },
      transaction: t,
    });

    const totalCod = encomiendas.reduce((sum, e) => sum + Number(e.monto_cobrar_cod), 0);
    const totalDescuentoEnvios = encomiendas.reduce(
      (sum, e) => sum + (e.quien_paga_envio === 'convenio' ? Number(e.costo_envio) : 0),
      0
    );
    const totalComisiones = Number(
      ((totalCod * Number(convenio.porcentaje_comision_agencia || 0)) / 100).toFixed(2)
    );
    const montoNeto = Number((totalCod - totalDescuentoEnvios - totalComisiones).toFixed(2));

    const pago = await PagoConvenio.create(
      {
        numero_recibo: `REC-CONV-${Date.now()}`,
        convenio_id: convenio.id,
        sede_id: sede_id || convenio.sede_origen_id,
        fecha_inicio_periodo,
        fecha_fin_periodo,
        cantidad_encomiendas: encomiendas.length,
        total_recaudado_cod: totalCod.toFixed(2),
        total_descuento_envios: totalDescuentoEnvios.toFixed(2),
        total_comisiones: totalComisiones,
        monto_neto_pagar: montoNeto,
        metodo_pago: metodo_pago || 'transferencia',
        numero_operacion: numero_operacion || null,
        estado: 'pendiente',
        observaciones: observaciones || null,
        registrado_por_id: req.user.id,
      },
      { transaction: t }
    );

    if (encomiendas.length > 0) {
      await Encomienda.update(
        { pago_convenio_id: pago.id },
        { where: { id: encomiendas.map((e) => e.id) }, transaction: t }
      );
    }

    await t.commit();
    return res.status(201).json({
      ok: true,
      message: 'Recibo de pago a convenio generado',
      data: pago,
    });
  } catch (error) {
    await t.rollback();
    next(error);
  }
}

async function listarPagosConvenios(req, res, next) {
  try {
    const where = {};
    if (req.user.rol.slug === ROLES.CONVENIO) {
      where.convenio_id = req.user.convenio_id;
    }
    const pagos = await PagoConvenio.findAll({
      where,
      include: [
        { model: Convenio, as: 'convenio', attributes: ['id', 'ruc', 'nombre_comercial'] },
        { model: Sede, as: 'sede', attributes: ['id', 'codigo', 'nombre'] },
      ],
      order: [['id', 'DESC']],
    });
    return res.json({ ok: true, data: pagos });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  abrirCaja,
  registrarMovimientoCaja,
  cerrarCaja,
  listarCajas,
  calcularLiquidacionMotorizado,
  listarLiquidacionesMotorizados,
  generarReciboPagoConvenio,
  listarPagosConvenios,
};
