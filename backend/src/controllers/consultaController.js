const axios = require('axios');
const { Op } = require('sequelize');
const { ConsultaApiCache } = require('../models');

const CACHE_TTL_DAYS = 30;

function normalizeReniecPayload(dni, payload) {
  const nombreCompleto =
    payload.nombreCompleto ||
    [payload.nombres, payload.apellidoPaterno, payload.apellidoMaterno].filter(Boolean).join(' ').trim() ||
    payload.nombre ||
    '';

  return {
    tipo_documento: 'DNI',
    numero_documento: dni,
    nombre_completo_razon_social: nombreCompleto,
    direccion: payload.direccion || null,
    ubigeo: payload.ubigeo || null,
    departamento: payload.departamento || null,
    provincia: payload.provincia || null,
    distrito: payload.distrito || null,
    estado_contribuyente: null,
    condicion_contribuyente: null,
    payload_json: payload,
  };
}

function normalizeSunatPayload(ruc, payload) {
  const razonSocial = payload.razonSocial || payload.nombre || payload.nombre_o_razon_social || '';
  return {
    tipo_documento: 'RUC',
    numero_documento: ruc,
    nombre_completo_razon_social: razonSocial,
    direccion: payload.direccion || payload.domicilioFiscal || null,
    ubigeo: payload.ubigeo || null,
    departamento: payload.departamento || null,
    provincia: payload.provincia || null,
    distrito: payload.distrito || null,
    estado_contribuyente: payload.estado || null,
    condicion_contribuyente: payload.condicion || null,
    payload_json: payload,
  };
}

async function fetchAndCacheDocumento({ tipo, numero, apiUrl, normalizer }) {
  const now = new Date();
  const cached = await ConsultaApiCache.findOne({
    where: {
      tipo_documento: tipo,
      numero_documento: numero,
      expira_en: { [Op.gt]: now },
    },
  });

  if (cached) {
    return { source: 'cache', data: cached };
  }

  const token = process.env.APIS_PERU_TOKEN;
  if (!token) {
    const err = new Error(
      `Documento ${tipo} ${numero} no encontrado en caché y APIS_PERU_TOKEN no está configurado en .env`
    );
    err.statusCode = 503;
    throw err;
  }

  const response = await axios.get(apiUrl, {
    params: { numero },
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    timeout: 8000,
  });

  const normalized = normalizer(numero, response.data);
  if (!normalized.nombre_completo_razon_social) {
    const err = new Error(`No se encontraron datos válidos en ${tipo} para ${numero}`);
    err.statusCode = 404;
    throw err;
  }

  const expiraEn = new Date(now.getTime() + CACHE_TTL_DAYS * 24 * 60 * 60 * 1000);

  await ConsultaApiCache.upsert({
    ...normalized,
    fuente_api: 'apis.net.pe',
    consultado_en: now,
    expira_en: expiraEn,
  });

  const saved = await ConsultaApiCache.findOne({
    where: { tipo_documento: tipo, numero_documento: numero },
  });

  return { source: 'api_externa', data: saved };
}

async function consultarDni(req, res, next) {
  try {
    const dni = (req.params.dni || '').trim();
    if (!/^\d{8}$/.test(dni)) {
      return res.status(400).json({ ok: false, message: 'El DNI debe tener exactamente 8 dígitos numéricos' });
    }

    const result = await fetchAndCacheDocumento({
      tipo: 'DNI',
      numero: dni,
      apiUrl: process.env.RENIEC_API_URL || 'https://api.apis.net.pe/v2/reniec/dni',
      normalizer: normalizeReniecPayload,
    });

    return res.json({ ok: true, ...result });
  } catch (error) {
    if (error.response?.status === 404) {
      return res.status(404).json({ ok: false, message: 'DNI no encontrado en RENIEC' });
    }
    next(error);
  }
}

async function consultarRuc(req, res, next) {
  try {
    const ruc = (req.params.ruc || '').trim();
    if (!/^\d{11}$/.test(ruc)) {
      return res.status(400).json({ ok: false, message: 'El RUC debe tener exactamente 11 dígitos numéricos' });
    }

    const result = await fetchAndCacheDocumento({
      tipo: 'RUC',
      numero: ruc,
      apiUrl: process.env.SUNAT_API_URL || 'https://api.apis.net.pe/v2/sunat/ruc',
      normalizer: normalizeSunatPayload,
    });

    return res.json({ ok: true, ...result });
  } catch (error) {
    if (error.response?.status === 404) {
      return res.status(404).json({ ok: false, message: 'RUC no encontrado en SUNAT' });
    }
    next(error);
  }
}

module.exports = { consultarDni, consultarRuc };
