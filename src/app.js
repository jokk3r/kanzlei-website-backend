import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import textsRouter from './routes/texts-routes.js';
import { errorHandler, notFoundHandler } from './middlewares/error.js';

export function createApp() {
  const app = express();

  app.use(express.json({ limit: '1mb' }));

  app.use(
    cors({
      origin: process.env.CORS_ORIGIN
        ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim())
        : '*',
      credentials: false,
    }),
  );

  app.use(helmet({}));

  app.use(morgan('dev'));

  app.get('/health', (req, res) => {
    res.json({ ok: true, status: 'healthy' });
  });

  app.use('/api/texts', textsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
