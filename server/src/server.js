const env = require('./config/env');
const prisma = require('./config/prisma');
const app = require('./app');

async function startServer() {
  try {
    await prisma.$connect();
    console.log('Connected to PostgreSQL database.');

    const server = app.listen(env.port, () => {
      console.log(`Sweety API server running on http://localhost:${env.port}`);
    });

    server.on('error', async (err) => {
      console.error('Server failed to listen:', err.message);
      await prisma.$disconnect();
      process.exit(1);
    });

    const shutdown = async () => {
      server.close(async () => {
        await prisma.$disconnect();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to start server:', err);
    await prisma.$disconnect();
    process.exit(1);
  }
}

startServer();
