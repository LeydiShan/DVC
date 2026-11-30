const { Op } = require('sequelize');
const { Convenio, Sede, Encomienda, HistorialEstadoEncomienda } = require('../models');
const { ESTADO_LABELS } = require('../utils/constants');

async function solicitarConvenioPublico(req, res, next) {
  try {
    const razonSocial = String(req.body.razonSocial || req.body.razon_social || '').trim();
    const nombreComercial = String(
      req.body.nombreComercial || req.body.nombre_comercial || razonSocial
    ).trim();
    const rucInput = String(req.body.ruc || '').replace(/\D/g, '');
    const contactoNombre = String(req.body.contactoNombre || req.body.contacto_nombre || '').trim();
    const telefono = String(req.body.telefono || '').trim();
    const email = String(req.body.email || '').trim() || null;
    const ciudadOperacion = String(req.body.ciudadOperacion || req.body.ciudad || '').trim();
    const volumenEstimado = String(req.body.volumenEstimado || req.body.volumen_estimado || '').trim();
    const rubro = String(req.body.rubro || '').trim();
    const direccionInput = String(req.body.direccion_fiscal || '').trim();

    if (!razonSocial || !contactoNombre || !telefono) {
      return res.status(400).json({
        ok: false,
        message: 'Complete el nombre de empresa/negocio, persona de contacto y teléfono',
      });
    }

    if (rucInput && rucInput.length !== 11) {
      return res.status(400).json({
        ok: false,
        message: 'El RUC debe tener exactamente 11 dígitos numéricos',
      });
    }

    if (rucInput) {
      const existeRuc = await Convenio.findOne({ where: { ruc: rucInput } });
      if (existeRuc) {
        return res.status(400).json({
          ok: false,
          message:
            existeRuc.estado === 'pendiente'
              ? 'Ya existe una solicitud pendiente en evaluación para este RUC'
              : 'Este RUC ya se encuentra registrado como convenio',
        });
      }
    }

    let sede = null;
    if (req.body.sede_origen_id) {
      sede = await Sede.findByPk(Number(req.body.sede_origen_id));
    }
    if (!sede && ciudadOperacion) {
      sede = await Sede.findOne({
        where: { ciudad: { [Op.like]: `%${ciudadOperacion}%` }, estado: 'activo' },
        order: [['id', 'ASC']],
      });
    }
    if (!sede) {
      sede = await Sede.findOne({ where: { estado: 'activo' }, order: [['id', 'ASC']] });
    }

    const rucFinal = rucInput || `00${Date.now().toString().slice(-9)}`;
    const detalles = [rubro ? `Rubro: ${rubro}` : null, volumenEstimado ? `Volumen: ${volumenEstimado}` : null]
      .filter(Boolean)
      .join(' · ');

    const convenio = await Convenio.create({
      ruc: rucFinal,
      razon_social: razonSocial,
      nombre_comercial: nombreComercial || razonSocial,
      direccion_fiscal: direccionInput || detalles || ciudadOperacion || null,
      ubigeo: sede?.ubigeo || '211101',
      telefono,
      email,
      contacto_nombre: contactoNombre,
      contacto_telefono: telefono,
      sede_origen_id: sede?.id || 1,
      categoria: 'C',
      tarifa_base_envio: 7.5,
      porcentaje_comision_agencia: 0.0,
      modalidad_pago: 'contraentrega',
      estado: 'pendiente',
    });

    return res.status(201).json({
      ok: true,
      message: 'Solicitud de convenio registrada en estado pendiente para evaluación.',
      data: {
        id: convenio.id,
        nombre_comercial: convenio.nombre_comercial,
        razon_social: convenio.razon_social,
        ruc: convenio.ruc,
        estado: convenio.estado,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function rastreoPublico(req, res, next) {
  try {
    const codigo = String(req.params.codigo || '').trim().toUpperCase();
    if (!codigo) {
      return res.status(400).json({ ok: false, message: 'Ingrese un código de seguimiento' });
    }

    const encomienda = await Encomienda.findOne({
      where: { codigo_tracking: codigo },
      include: [
        { model: Sede, as: 'sedeOrigen', attributes: ['id', 'codigo', 'nombre', 'ciudad'] },
        { model: Sede, as: 'sedeDestino', attributes: ['id', 'codigo', 'nombre', 'ciudad'] },
        {
          model: HistorialEstadoEncomienda,
          as: 'historial',
          attributes: ['estado_nuevo', 'comentario', 'fecha_evento'],
          include: [{ model: Sede, as: 'sede', attributes: ['nombre', 'ciudad'] }],
          order: [['fecha_evento', 'ASC']],
        },
      ],
    });

    if (!encomienda) {
      return res.status(404).json({
        ok: false,
        message: 'No se encontró ningún envío con ese código.',
      });
    }

    const fechaBase = encomienda.updated_at || encomienda.created_at;
    const fechaFormateada = fechaBase
      ? new Date(fechaBase).toLocaleString('es-PE', {
          dateStyle: 'medium',
          timeStyle: 'short',
        })
      : null;

    const estadoLegible = ESTADO_LABELS[encomienda.estado_actual] || encomienda.estado_actual;

    return res.json({
      ok: true,
      codigo: encomienda.codigo_tracking,
      estado: estadoLegible,
      estado_key: encomienda.estado_actual,
      origen: encomienda.sedeOrigen?.nombre || encomienda.sedeOrigen?.ciudad || 'Juliaca',
      destino: encomienda.sedeDestino?.nombre || encomienda.sedeDestino?.ciudad || 'Destino',
      fecha: encomienda.created_at,
      actualizado_en: fechaFormateada,
      historial: (encomienda.historial || []).map((h) => ({
        estado: ESTADO_LABELS[h.estado_nuevo] || h.estado_nuevo,
        estado_key: h.estado_nuevo,
        sede: h.sede?.nombre || null,
        comentario: h.comentario,
        fecha_evento: h.fecha_evento,
      })),
    });
  } catch (error) {
    next(error);
  }
}

async function listarSedesPublicas(_req, res, next) {
  try {
    const sedes = await Sede.findAll({
      where: { estado: 'activo' },
      attributes: ['id', 'codigo', 'nombre', 'ciudad', 'sector', 'ubigeo', 'direccion', 'es_sede_principal'],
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

module.exports = {
  solicitarConvenioPublico,
  rastreoPublico,
  listarSedesPublicas,
};
