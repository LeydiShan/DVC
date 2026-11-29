const { Op } = require('sequelize');
const { Cliente, Sede, Encomienda } = require('../models');

async function listarClientes(req, res, next) {
  try {
    const { q, sede_destino_id } = req.query;
    const where = {};

    if (sede_destino_id) where.sede_destino_id = Number(sede_destino_id);
    if (q && q.trim()) {
      const term = `%${q.trim()}%`;
      where[Op.or] = [
        { numero_documento: { [Op.like]: term } },
        { nombres_razon_social: { [Op.like]: term } },
        { telefono: { [Op.like]: term } },
      ];
    }

    const clientes = await Cliente.findAll({
      where,
      include: [
        { model: Sede, as: 'sedeDestino', attributes: ['id', 'codigo', 'nombre', 'ciudad', 'sector', 'ubigeo'] },
      ],
      order: [['id', 'DESC']],
    });

    return res.json({ ok: true, data: clientes });
  } catch (error) {
    next(error);
  }
}

async function crearCliente(req, res, next) {
  try {
    const {
      tipo_documento,
      numero_documento,
      nombres_razon_social,
      telefono,
      telefono_alternativo,
      email,
      direccion_principal,
      referencia,
      ubigeo,
      sede_destino_id,
    } = req.body;

    if (!numero_documento || !nombres_razon_social || !telefono) {
      return res.status(400).json({
        ok: false,
        message: 'numero_documento, nombres_razon_social y telefono son obligatorios',
      });
    }

    const cliente = await Cliente.create({
      tipo_documento: tipo_documento || 'DNI',
      numero_documento: numero_documento.trim(),
      nombres_razon_social: nombres_razon_social.trim(),
      telefono: telefono.trim(),
      telefono_alternativo: telefono_alternativo || null,
      email: email || null,
      direccion_principal: direccion_principal || null,
      referencia: referencia || null,
      ubigeo: ubigeo || null,
      sede_destino_id: sede_destino_id ? Number(sede_destino_id) : null,
    });

    const creado = await Cliente.findByPk(cliente.id, {
      include: [{ model: Sede, as: 'sedeDestino', attributes: ['id', 'codigo', 'nombre', 'ciudad', 'sector', 'ubigeo'] }],
    });

    return res.status(201).json({ ok: true, message: 'Cliente registrado', data: creado });
  } catch (error) {
    next(error);
  }
}

async function actualizarCliente(req, res, next) {
  try {
    const cliente = await Cliente.findByPk(req.params.id);
    if (!cliente) {
      return res.status(404).json({ ok: false, message: 'Cliente no encontrado' });
    }

    await cliente.update({
      ...req.body,
      sede_destino_id: req.body.sede_destino_id ? Number(req.body.sede_destino_id) : null,
    });

    const actualizado = await Cliente.findByPk(cliente.id, {
      include: [{ model: Sede, as: 'sedeDestino', attributes: ['id', 'codigo', 'nombre', 'ciudad', 'sector', 'ubigeo'] }],
    });

    return res.json({ ok: true, message: 'Cliente actualizado', data: actualizado });
  } catch (error) {
    next(error);
  }
}

async function eliminarCliente(req, res, next) {
  try {
    const cliente = await Cliente.findByPk(req.params.id);
    if (!cliente) {
      return res.status(404).json({ ok: false, message: 'Cliente no encontrado' });
    }

    const envios = await Encomienda.count({ where: { cliente_destinatario_id: cliente.id } });
    if (envios > 0) {
      return res.status(400).json({
        ok: false,
        message: 'No se puede eliminar: el cliente tiene encomiendas registradas en el historial',
      });
    }

    await cliente.destroy();
    return res.json({ ok: true, message: 'Cliente eliminado correctamente' });
  } catch (error) {
    next(error);
  }
}

module.exports = { listarClientes, crearCliente, actualizarCliente, eliminarCliente };
