import 'dotenv/config';
import http from 'http';
import { createApp } from './app.js';
import { connectToDatabase, disconnectFromDatabase } from './db/mongo.js';

async function bootstrap() {
  const port = Number(process.env.PORT || 4000);
  const mongoUri = String(process.env.MONGODB_URI);

  await connectToDatabase(mongoUri);

  const app = createApp();
  const server = http.createServer(app);

  server.listen(port, () => {
    console.log(`[HTTP] Server listening on http://localhost:${port}`);
  });

  const shutdown = async (signal) => {
    console.log(`[HTTP] Received ${signal}, shutting down...`);
    server.close(async (err) => {
      if (err) {
        console.error('[HTTP] Close error:', err);
        process.exit(1);
      }
      try {
        await disconnectFromDatabase();
      } catch (dbErr) {
        console.error('[DB] Disconnect error:', dbErr);
      } finally {
        process.exit(0);
      }
    });
  };

  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });

  process.on('unhandledRejection', (reason) => {
    console.error('[UNHANDLED_REJECTION]', reason);
  });

  process.on('uncaughtException', (error) => {
    console.error('[UNCAUGHT_EXCEPTION]', error);
    process.exit(1);
  });
}

bootstrap().catch((err) => {
  console.error('[BOOT] Fatal error:', err);
  process.exit(1);
});
