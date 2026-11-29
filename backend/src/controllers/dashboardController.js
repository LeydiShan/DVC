const { Op, fn, col } = require('sequelize');
const { Sede, Encomienda, Convenio, Motorizado, LiquidacionCaja, Usuario, Cliente } = require('../models');
const { ROLES, ESTADOS_ENCOMIENDA } = require('../utils/constants');

async function obtenerResumenDashboard(req, res, next) {
  try {
    const { sede_id } = req.query;
    const roleSlug = req.user.rol.slug;

    const encWhere = {};
    if (roleSlug === ROLES.CONVENIO) {
      encWhere.convenio_id = req.user.convenio_id;
    } else if (roleSlug === ROLES.MOTORIZADO) {
      encWhere.motorizado_id = req.user.perfilMotorizado?.id || -1;
    }

    if (sede_id) {
      const sid = Number(sede_id);
      encWhere[Op.or] = [{ sede_origen_id: sid }, { sede_destino_id: sid }];
    }

    const hoyInicio = new Date();
    hoyInicio.setHours(0, 0, 0, 0);
    const hoyFin = new Date();
    hoyFin.setHours(23, 59, 59, 999);

    const [sedes, encomiendasPorEstado, totalHoy, entregadosHoy, recaudoCodHoy, conveniosActivos, motorizadosActivos, recientes] =
      await Promise.all([
        Sede.findAll({
          where: { estado: 'activo' },
          order: [
            ['es_sede_principal', 'DESC'],
            ['ciudad', 'ASC'],
            ['sector', 'ASC'],
          ],
        }),
        Encomienda.findAll({
          where: encWhere,
          attributes: ['estado_actual', [fn('COUNT', col('id')), 'cantidad']],
          group: ['estado_actual'],
          raw: true,
        }),
        Encomienda.count({
          where: { ...encWhere, created_at: { [Op.between]: [hoyInicio, hoyFin] } },
        }),
        Encomienda.count({
          where: {
            ...encWhere,
            estado_actual: 'entregado',
            fecha_entrega_real: { [Op.between]: [hoyInicio, hoyFin] },
          },
        }),
        Encomienda.sum('monto_cobrar_cod', {
          where: {
            ...encWhere,
            estado_actual: 'entregado',
            fecha_entrega_real: { [Op.between]: [hoyInicio, hoyFin] },
          },
        }),
        roleSlug === ROLES.CONVENIO ? Promise.resolve(1) : Convenio.count({ where: { estado: 'activo' } }),
        Motorizado.count({
          where: sede_id ? { estado: 'activo', sede_id: Number(sede_id) } : { estado: 'activo' },
        }),
        Encomienda.findAll({
          where: encWhere,
          include: [
            { model: Cliente, as: 'destinatario', attributes: ['nombres_razon_social', 'telefono'] },
            { model: Convenio, as: 'convenio', attributes: ['nombre_comercial'] },
            { model: Sede, as: 'sedeDestino', attributes: ['codigo', 'nombre', 'ciudad', 'sector'] },
          ],
          order: [['id', 'DESC']],
          limit: 8,
        }),
      ]);

    // Métricas desglosadas por sede (Juliaca Sectores 1-4, Azángaro, Lampa)
    const porSedeDestino = await Encomienda.findAll({
      where: roleSlug === ROLES.CONVENIO ? { convenio_id: req.user.convenio_id } : {},
      attributes: [
        'sede_destino_id',
        'estado_actual',
        [fn('COUNT', col('id')), 'cantidad'],
        [fn('SUM', col('monto_cobrar_cod')), 'suma_cod'],
        [fn('SUM', col('costo_envio')), 'suma_envio'],
      ],
      group: ['sede_destino_id', 'estado_actual'],
      raw: true,
    });

    const motorizadosPorSede = await Motorizado.findAll({
      where: { estado: 'activo' },
      attributes: ['sede_id', [fn('COUNT', col('id')), 'cantidad']],
      group: ['sede_id'],
      raw: true,
    });

    const cajasAbiertas = await LiquidacionCaja.count({
      where: { estado: 'abierta', ...(sede_id ? { sede_id: Number(sede_id) } : {}) },
    });

    const motMap = new Map(motorizadosPorSede.map((m) => [Number(m.sede_id), Number(m.cantidad)]));

    const metricasPorSede = sedes.map((sede) => {
      const filas = porSedeDestino.filter((r) => Number(r.sede_destino_id) === sede.id);
      const conteoEstados = {};
      for (const est of ESTADOS_ENCOMIENDA) conteoEstados[est] = 0;

      let totalEncomiendas = 0;
      let totalCod = 0;
      let totalEnvios = 0;

      for (const f of filas) {
        const cant = Number(f.cantidad || 0);
        conteoEstados[f.estado_actual] = cant;
        totalEncomiendas += cant;
        totalCod += Number(f.suma_cod || 0);
        totalEnvios += Number(f.suma_envio || 0);
      }

      const enProceso =
        conteoEstados.en_origen +
        conteoEstados.en_camino +
        conteoEstados.en_almacen +
        conteoEstados.agendado +
        conteoEstados.en_ruta +
        conteoEstados.en_direccion;

      return {
        sede: {
          id: sede.id,
          codigo: sede.codigo,
          nombre: sede.nombre,
          ciudad: sede.ciudad,
          sector: sede.sector,
          ubigeo: sede.ubigeo,
          es_sede_principal: sede.es_sede_principal,
        },
        total_encomiendas: totalEncomiendas,
        en_proceso: enProceso,
        entregados: conteoEstados.entregado,
        visitado_nc: conteoEstados.visitado_nc,
        motivado: conteoEstados.motivado,
        devueltos: conteoEstados.devuelto,
        motorizados_activos: motMap.get(sede.id) || 0,
        total_cod: Number(totalCod.toFixed(2)),
        total_envios: Number(totalEnvios.toFixed(2)),
      };
    });

    const resumenEstados = {};
    for (const est of ESTADOS_ENCOMIENDA) resumenEstados[est] = 0;
    let totalGeneral = 0;
    for (const row of encomiendasPorEstado) {
      resumenEstados[row.estado_actual] = Number(row.cantidad);
      totalGeneral += Number(row.cantidad);
    }

    return res.json({
      ok: true,
      actualizado_en: new Date().toISOString(),
      data: {
        kpis: {
          total_encomiendas: totalGeneral,
          registradas_hoy: totalHoy,
          entregadas_hoy: entregadosHoy,
          recaudo_cod_hoy: Number(recaudoCodHoy || 0),
          convenios_activos: conveniosActivos,
          motorizados_activos: motorizadosActivos,
          cajas_abiertas: cajasAbiertas,
        },
        estados: resumenEstados,
        metricas_por_sede: metricasPorSede,
        recientes,
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { obtenerResumenDashboard };
