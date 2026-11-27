import 'dotenv/config';
import http from 'http';
import path from 'path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { connectDatabase, getDatabaseMode } from './server/config/db.ts';
import { seedDemoData } from './server/seed/demoData.ts';
import { initSocketServer } from './server/socket.ts';
import authRoutes from './server/routes/auth.ts';
import complaintRoutes from './server/routes/complaints.ts';
import messageRoutes from './server/routes/messages.ts';
import notificationRoutes from './server/routes/notifications.ts';
import feedbackRoutes from './server/routes/feedback.ts';
import adminRoutes from './server/routes/admin.ts';

async function bootstrap(): Promise<void> {
  const { embedded } = await connectDatabase();
  await seedDemoData();

  const app = express();
  const httpServer = http.createServer(app);

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  initSocketServer(httpServer);

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      databaseMode: getDatabaseMode().embedded ? 'embedded-mongodb' : 'external-mongodb',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/complaints', complaintRoutes);
  app.use('/api/complaints', messageRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/feedback', feedbackRoutes);
  app.use('/api/admin', adminRoutes);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(
      `CampusCare server running on http://0.0.0.0:${port} (${
        embedded ? 'Embedded MongoDB' : 'Configured MongoDB'
      })`
    );
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start CampusCare server:', err);
  process.exit(1);
});
