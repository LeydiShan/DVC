require('dotenv').config();
const app = require('./app');
const { testConnection } = require('./config/database');

const PORT = Number(process.env.PORT) || 4000;

async function startServer() {
  try {
    await testConnection();
  } catch (error) {
    console.warn(
      '⚠️ No se pudo conectar a MariaDB al iniciar (verifique que el servicio esté activo y la BD DVC creada):',
      error.message
    );
  }

  app.listen(PORT, () => {
    console.log(`🚀 Servidor DVC Backend ejecutándose en http://localhost:${PORT}/api`);
  });
}

startServer();
