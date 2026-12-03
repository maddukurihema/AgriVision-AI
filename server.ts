import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { authRouter } from './src/server/auth.ts';
import { weatherRouter } from './src/server/weather.ts';
import {
  analyticsRouter,
  assistantRouter,
  cropsRouter,
  detectionRouter,
  reportsRouter,
} from './src/server/routes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'AgriVision AI' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/detection', detectionRouter);
  app.use('/api/weather', weatherRouter);
  app.use('/api/crops', cropsRouter);
  app.use('/api/assistant', assistantRouter);
  app.use('/api/analytics', analyticsRouter);
  app.use('/api/reports', reportsRouter);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AgriVision AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AgriVision AI server:', err);
  process.exit(1);
});
