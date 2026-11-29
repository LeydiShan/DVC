function notFoundHandler(req, res) {
  res.status(404).json({
    ok: false,
    message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, req, res, _next) {
  console.error('❌ Error en API:', err);

  if (err.name === 'SequelizeValidationError' || err.name === 'SequelizeUniqueConstraintError') {
    return res.status(400).json({
      ok: false,
      message: 'Error de validación en base de datos',
      errors: err.errors?.map((e) => ({ field: e.path, message: e.message })) || [],
    });
  }

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    ok: false,
    message: err.message || 'Error interno del servidor',
  });
}

module.exports = { notFoundHandler, errorHandler };
