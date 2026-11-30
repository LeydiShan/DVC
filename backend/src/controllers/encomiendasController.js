const crypto = require('crypto');
const { Op } = require('sequelize');
const {
  sequelize,
  Encomienda,
  Cliente,
  Convenio,
  Sede,
  Motorizado,
  Usuario,
  HistorialEstadoEncomienda,
  RegistroLlamada,
} = require('../models');
const { ROLES, ESTADOS_ENCOMIENDA, ESTADOS_TERMINALES, MAX_VISITAS_FALLIDAS } = require('../utils/constants');

function generarCodigoTracking() {
  const fecha = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const random = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `DVC-${fecha}-${random}`;
}

function getTomorrowDateOnly() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toISOString().slice(0, 10);
}

function applyRoleScope(req, where = {}) {
  const roleSlug = req.user.rol.slug;
  if (roleSlug === ROLES.CONVENIO) {
    where.convenio_id = req.user.convenio_id;
  } else if (roleSlug === ROLES.MOTORIZADO) {
    where.motorizado_id = req.user.perfilMotorizado?.id || -1;
  } else if (roleSlug === ROLES.CLIENTE) {
    where.registrado_por_id = req.user.id;
  }
  return where;
}

const ENCOMIENDA_INCLUDES = [
  { model: Convenio, as: 'convenio', attributes: ['id', 'ruc', 'nombre_comercial', 'razon_social'] },
  { model: Cliente, as: 'destinatario' },
  { model: Sede, as: 'sedeOrigen', attributes: ['id', 'codigo', 'nombre', 'ciudad', 'sector', 'ubigeo'] },
  { model: Sede, as: 'sedeDestino', attributes: ['id', 'codigo', 'nombre', 'ciudad', 'sector', 'ubigeo'] },
  {
    model: Motorizado,
    as: 'motorizado',
    include: [{ model: Usuario, as: 'usuario', attributes: ['id', 'nombres', 'apellidos', 'telefono'] }],
  },
];

async function listarEncomiendas(req, res, next) {
  try {
    const where = applyRoleScope(req, {});
    const { estado, sede_origen_id, sede_destino_id, convenio_id, codigo_tracking } = req.query;

    if (estado && ESTADOS_ENCOMIENDA.includes(estado)) where.estado_actual = estado;
    if (sede_origen_id) where.sede_origen_id = Number(sede_origen_id);
    if (sede_destino_id) where.sede_destino_id = Number(sede_destino_id);
    if (convenio_id && req.user.rol.slug !== ROLES.CONVENIO) where.convenio_id = Number(convenio_id);
    if (codigo_tracking) where.codigo_tracking = codigo_tracking.trim();

    const encomiendas = await Encomienda.findAll({
      where,
      include: ENCOMIENDA_INCLUDES,
      order: [['id', 'DESC']],
    });

    return res.json({ ok: true, data: encomiendas });
  } catch (error) {
    next(error);
  }
}

async function listarMisEnvios(req, res, next) {
  try {
    const roleSlug = req.user.rol.slug;
    const where = {};

    if (roleSlug === ROLES.CONVENIO) {
      where.convenio_id = req.user.convenio_id;
    } else if (roleSlug === ROLES.MOTORIZADO) {
      where.motorizado_id = req.user.perfilMotorizado?.id || -1;
    } else {
      where.registrado_por_id = req.user.id;
    }

    if (req.query.estado && ESTADOS_ENCOMIENDA.includes(req.query.estado)) {
      where.estado_actual = req.query.estado;
    }

    const encomiendas = await Encomienda.findAll({
      where,
      include: [
        ...ENCOMIENDA_INCLUDES,
        {
          model: HistorialEstadoEncomienda,
          as: 'historial',
          attributes: ['id', 'estado_nuevo', 'comentario', 'fecha_evento'],
        },
      ],
      order: [['id', 'DESC']],
    });

    return res.json({ ok: true, data: encomiendas });
  } catch (error) {
    next(error);
  }
}

async function obtenerPorTracking(req, res, next) {
  try {
    const where = applyRoleScope(req, { codigo_tracking: req.params.codigo.trim() });

    const encomienda = await Encomienda.findOne({
      where,
      include: [
        ...ENCOMIENDA_INCLUDES,
        {
          model: HistorialEstadoEncomienda,
          as: 'historial',
          include: [
            { model: Usuario, as: 'usuario', attributes: ['id', 'nombres', 'apellidos'] },
            { model: Sede, as: 'sede', attributes: ['id', 'codigo', 'nombre'] },
          ],
          order: [['fecha_evento', 'ASC']],
        },
        {
          model: RegistroLlamada,
          as: 'llamadas',
          include: [{ model: Usuario, as: 'usuario', attributes: ['id', 'nombres', 'apellidos'] }],
          order: [['fecha_llamada', 'DESC']],
        },
      ],
    });

    if (!encomienda) {
      return res.status(404).json({ ok: false, message: 'Encomienda no encontrada' });
    }

    return res.json({ ok: true, data: encomienda });
  } catch (error) {
    next(error);
  }
}

async function crearEncomienda(req, res, next) {
  const t = await sequelize.transaction();
  try {
    const {
      convenio_id,
      cliente_destinatario_id,
      destinatario,
      sede_origen_id,
      sede_destino_id,
      estado_inicial,
      descripcion_contenido,
      peso_kg,
      cantidad_paquetes,
      direccion_entrega,
      referencia_entrega,
      ubigeo_entrega,
      telefono_contacto,
      monto_cobrar_cod,
      costo_envio,
      quien_paga_envio,
      metodo_pago_cobrado,
      fecha_agendada,
      observaciones,
    } = req.body;

    const nombreDestinatario = (
      destinatario?.nombres_razon_social ||
      destinatario?.nombre_completo ||
      ''
    ).trim();
    const sedeOrigenFinal = Number(sede_origen_id || req.user.sede_id || 1);
    const telefonoFinal = (telefono_contacto || destinatario?.telefono || '').trim();

    if (
      (!cliente_destinatario_id && (!destinatario?.numero_documento || !nombreDestinatario)) ||
      !sede_destino_id ||
      !descripcion_contenido ||
      !direccion_entrega ||
      !telefonoFinal
    ) {
      await t.rollback();
      return res.status(400).json({
        ok: false,
        message:
          'Faltan campos obligatorios: destinatario, sede_destino_id, descripcion_contenido, direccion_entrega y telefono_contacto',
      });
    }

    let cliente = null;
    if (cliente_destinatario_id) {
      cliente = await Cliente.findByPk(cliente_destinatario_id, { transaction: t });
      if (!cliente) {
        await t.rollback();
        return res.status(404).json({ ok: false, message: 'Cliente destinatario no encontrado' });
      }
    } else {
      const tipoDoc = destinatario.tipo_documento || 'DNI';
      cliente = await Cliente.findOne({
        where: { tipo_documento: tipoDoc, numero_documento: destinatario.numero_documento.trim() },
        transaction: t,
      });

      if (!cliente) {
        cliente = await Cliente.create(
          {
            tipo_documento: tipoDoc,
            numero_documento: destinatario.numero_documento.trim(),
            nombres_razon_social: nombreDestinatario,
            telefono: destinatario.telefono || telefonoFinal,
            email: destinatario.email || null,
            direccion_principal: direccion_entrega,
            referencia: referencia_entrega || null,
            ubigeo: ubigeo_entrega || null,
            sede_destino_id,
          },
          { transaction: t }
        );
      }
    }

    const roleSlug = req.user.rol.slug;
    const convenioFinal =
      roleSlug === ROLES.CLIENTE
        ? null
        : roleSlug === ROLES.CONVENIO
          ? req.user.convenio_id
          : convenio_id || null;

    const estadoInicialValido = ['en_origen', 'en_almacen', 'agendado'].includes(estado_inicial)
      ? estado_inicial
      : 'en_origen';

    const metodosValidos = ['pendiente', 'efectivo', 'yape', 'plin', 'transferencia', 'pos'];
    const metodoPagoFinal = metodosValidos.includes(metodo_pago_cobrado) ? metodo_pago_cobrado : 'pendiente';

    const codigoTracking = generarCodigoTracking();

    const encomienda = await Encomienda.create(
      {
        codigo_tracking: codigoTracking,
        convenio_id: convenioFinal,
        cliente_destinatario_id: cliente.id,
        sede_origen_id: sedeOrigenFinal,
        sede_destino_id,
        registrado_por_id: req.user.id,
        estado_actual: estadoInicialValido,
        descripcion_contenido,
        peso_kg: peso_kg ?? 1.0,
        cantidad_paquetes: cantidad_paquetes ?? 1,
        direccion_entrega,
        referencia_entrega,
        ubigeo_entrega,
        telefono_contacto: telefonoFinal,
        monto_cobrar_cod: monto_cobrar_cod ?? 0.0,
        costo_envio: costo_envio ?? 0.0,
        quien_paga_envio: quien_paga_envio || (convenioFinal ? 'convenio' : 'remitente'),
        metodo_pago_cobrado: metodoPagoFinal,
        fecha_agendada:
          fecha_agendada ||
          (estadoInicialValido === 'agendado' ? new Date().toISOString().slice(0, 10) : null),
        observaciones,
      },
      { transaction: t }
    );

    await HistorialEstadoEncomienda.create(
      {
        encomienda_id: encomienda.id,
        estado_anterior: null,
        estado_nuevo: estadoInicialValido,
        usuario_id: req.user.id,
        sede_id: sedeOrigenFinal,
        comentario:
          roleSlug === ROLES.CLIENTE
            ? 'Pre-guía registrada por cliente desde portal web'
            : roleSlug === ROLES.CONVENIO
              ? 'Envío registrado por convenio desde portal web'
              : estadoInicialValido === 'agendado'
                ? 'Ingreso rápido de paquetería con entrega agendada'
                : 'Registro inicial de encomienda en recepción/almacén',
      },
      { transaction: t }
    );

    await t.commit();

    const creada = await Encomienda.findByPk(encomienda.id, { include: ENCOMIENDA_INCLUDES });
    return res.status(201).json({
      ok: true,
      message: 'Encomienda registrada exitosamente',
      data: creada,
    });
  } catch (error) {
    await t.rollback();
    next(error);
  }
}

async function registrarLlamada(req, res, next) {
  try {
    const encomiendaId = Number(req.params.id);
    const where = applyRoleScope(req, { id: encomiendaId });
    const encomienda = await Encomienda.findOne({ where });

    if (!encomienda) {
      return res.status(404).json({ ok: false, message: 'Encomienda no encontrada o sin acceso' });
    }

    const { numero_marcado, resultado_llamada, duracion_segundos, observacion, evidencia_captura_url } =
      req.body;

    if (!resultado_llamada) {
      return res.status(400).json({ ok: false, message: 'resultado_llamada es obligatorio' });
    }

    const llamada = await RegistroLlamada.create({
      encomienda_id: encomienda.id,
      usuario_id: req.user.id,
      numero_marcado: numero_marcado || encomienda.telefono_contacto,
      resultado_llamada,
      duracion_segundos: Number(duracion_segundos || 0),
      observacion: observacion || null,
      evidencia_captura_url: evidencia_captura_url || null,
      validado_para_visita_nc: true,
    });

    return res.status(201).json({
      ok: true,
      message: 'Llamada registrada correctamente',
      data: llamada,
    });
  } catch (error) {
    next(error);
  }
}

async function asignarMotorizado(req, res, next) {
  const t = await sequelize.transaction();
  try {
    const encomienda = await Encomienda.findByPk(req.params.id, { transaction: t });
    if (!encomienda) {
      await t.rollback();
      return res.status(404).json({ ok: false, message: 'Encomienda no encontrada' });
    }

    const { motorizado_id, estado_nuevo, fecha_agendada } = req.body;
    const motorizado = await Motorizado.findByPk(motorizado_id, { transaction: t });
    if (!motorizado || motorizado.estado !== 'activo') {
      await t.rollback();
      return res.status(404).json({ ok: false, message: 'Motorizado no encontrado o inactivo' });
    }

    const estadoAnterior = encomienda.estado_actual;
    const targetEstado =
      estado_nuevo && ['agendado', 'en_ruta'].includes(estado_nuevo) ? estado_nuevo : 'agendado';

    await encomienda.update(
      {
        motorizado_id: motorizado.id,
        estado_actual: targetEstado,
        fecha_agendada: fecha_agendada || encomienda.fecha_agendada || new Date().toISOString().slice(0, 10),
      },
      { transaction: t }
    );

    await HistorialEstadoEncomienda.create(
      {
        encomienda_id: encomienda.id,
        estado_anterior: estadoAnterior,
        estado_nuevo: targetEstado,
        usuario_id: req.user.id,
        sede_id: req.user.sede_id || encomienda.sede_destino_id,
        motorizado_id: motorizado.id,
        comentario: 'Asignación de motorizado para despacho',
      },
      { transaction: t }
    );

    await t.commit();
    return res.json({ ok: true, message: 'Motorizado asignado', data: encomienda });
  } catch (error) {
    await t.rollback();
    next(error);
  }
}

async function cambiarEstado(req, res, next) {
  const t = await sequelize.transaction();
  try {
    const where = applyRoleScope(req, { id: Number(req.params.id) });
    const encomienda = await Encomienda.findOne({ where, transaction: t });

    if (!encomienda) {
      await t.rollback();
      return res.status(404).json({ ok: false, message: 'Encomienda no encontrada o sin acceso' });
    }

    const {
      nuevo_estado,
      comentario,
      latitud,
      longitud,
      metodo_pago_cobrado,
      foto_evidencia_url,
      firma_receptor_nombre,
      firma_receptor_dni,
    } = req.body;

    if (!ESTADOS_ENCOMIENDA.includes(nuevo_estado)) {
      await t.rollback();
      return res.status(400).json({ ok: false, message: 'Estado operativo inválido' });
    }

    if (ESTADOS_TERMINALES.includes(encomienda.estado_actual) && req.user.rol.slug !== ROLES.SUPERADMIN) {
      await t.rollback();
      return res.status(400).json({
        ok: false,
        message: `La encomienda ya se encuentra en estado terminal (${encomienda.estado_actual})`,
      });
    }

    const estadoAnterior = encomienda.estado_actual;

    // REGLA ESTRICTA 6: Validación obligatoria de registro_llamadas antes de marcar visitado_nc + máx 2 visitas
    if (nuevo_estado === 'visitado_nc') {
      if (encomienda.intentos_visita >= (encomienda.max_visitas || MAX_VISITAS_FALLIDAS)) {
        await t.rollback();
        return res.status(400).json({
          ok: false,
          message: 'La encomienda ya alcanzó el máximo de 2 visitas fallidas permitidas',
        });
      }

      const inicioHoy = new Date();
      inicioHoy.setHours(0, 0, 0, 0);

      const llamadaValidada = await RegistroLlamada.findOne({
        where: {
          encomienda_id: encomienda.id,
          validado_para_visita_nc: true,
          fecha_llamada: { [Op.gte]: inicioHoy },
        },
        order: [['fecha_llamada', 'DESC']],
        transaction: t,
      });

      if (!llamadaValidada) {
        await t.rollback();
        return res.status(400).json({
          ok: false,
          message:
            'Validación obligatoria: debe registrar primero una llamada en registro_llamadas hoy antes de marcar visitado_nc',
        });
      }

      const nuevosIntentos = encomienda.intentos_visita + 1;

      await HistorialEstadoEncomienda.create(
        {
          encomienda_id: encomienda.id,
          estado_anterior: estadoAnterior,
          estado_nuevo: 'visitado_nc',
          usuario_id: req.user.id,
          sede_id: req.user.sede_id || encomienda.sede_destino_id,
          motorizado_id: encomienda.motorizado_id,
          comentario: comentario || `Visita fallida #${nuevosIntentos} (llamada validada #${llamadaValidada.id})`,
          latitud: latitud ?? null,
          longitud: longitud ?? null,
        },
        { transaction: t }
      );

      if (nuevosIntentos === 1) {
        // 1ra visita fallida: reagendamiento automático al día siguiente
        const fechaManana = getTomorrowDateOnly();
        await encomienda.update(
          {
            intentos_visita: nuevosIntentos,
            estado_actual: 'agendado',
            fecha_agendada: fechaManana,
            observaciones: comentario || encomienda.observaciones,
          },
          { transaction: t }
        );

        await HistorialEstadoEncomienda.create(
          {
            encomienda_id: encomienda.id,
            estado_anterior: 'visitado_nc',
            estado_nuevo: 'agendado',
            usuario_id: req.user.id,
            sede_id: req.user.sede_id || encomienda.sede_destino_id,
            motorizado_id: encomienda.motorizado_id,
            comentario: `Reagendamiento automático al día siguiente (${fechaManana}) tras 1ra visita fallida`,
          },
          { transaction: t }
        );

        await t.commit();
        return res.json({
          ok: true,
          message: `1ra visita fallida registrada; encomienda reagendada automáticamente para ${fechaManana}`,
          data: encomienda,
        });
      }

      // 2da visita fallida: alcanza máximo de 2 visitas -> pasa a devuelto
      await encomienda.update(
        {
          intentos_visita: nuevosIntentos,
          estado_actual: 'devuelto',
          observaciones: comentario || encomienda.observaciones,
        },
        { transaction: t }
      );

      await HistorialEstadoEncomienda.create(
        {
          encomienda_id: encomienda.id,
          estado_anterior: 'visitado_nc',
          estado_nuevo: 'devuelto',
          usuario_id: req.user.id,
          sede_id: req.user.sede_id || encomienda.sede_destino_id,
          motorizado_id: encomienda.motorizado_id,
          comentario: 'Devolución automática tras alcanzar el máximo de 2 visitas fallidas',
        },
        { transaction: t }
      );

      await t.commit();
      return res.json({
        ok: true,
        message: '2da visita fallida registrada; encomienda marcada como devuelto por límite de visitas',
        data: encomienda,
      });
    }

    // Transición estándar de estados
    const updates = {
      estado_actual: nuevo_estado,
    };

    if (nuevo_estado === 'entregado') {
      updates.fecha_entrega_real = new Date();
      if (metodo_pago_cobrado) updates.metodo_pago_cobrado = metodo_pago_cobrado;
      if (foto_evidencia_url) updates.foto_evidencia_url = foto_evidencia_url;
      if (firma_receptor_nombre) updates.firma_receptor_nombre = firma_receptor_nombre;
      if (firma_receptor_dni) updates.firma_receptor_dni = firma_receptor_dni;
    }

    await encomienda.update(updates, { transaction: t });

    await HistorialEstadoEncomienda.create(
      {
        encomienda_id: encomienda.id,
        estado_anterior: estadoAnterior,
        estado_nuevo: nuevo_estado,
        usuario_id: req.user.id,
        sede_id: req.user.sede_id || encomienda.sede_destino_id,
        motorizado_id: encomienda.motorizado_id,
        comentario: comentario || null,
        latitud: latitud ?? null,
        longitud: longitud ?? null,
      },
      { transaction: t }
    );

    await t.commit();
    return res.json({
      ok: true,
      message: `Estado actualizado a ${nuevo_estado}`,
      data: encomienda,
    });
  } catch (error) {
    await t.rollback();
    next(error);
  }
}

module.exports = {
  listarEncomiendas,
  listarMisEnvios,
  obtenerPorTracking,
  crearEncomienda,
  registrarLlamada,
  asignarMotorizado,
  cambiarEstado,
};
