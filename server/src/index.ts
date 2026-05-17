// Beat Inspiration — Express Server Entry Point
import express from 'express';
import cors from 'cors';
import { config } from './config';
import { errorHandler } from './middleware/error-handler';
import { initDb, seedDatabase } from './db';
import stylesRouter from './routes/styles.route';
import generateRouter from './routes/generate.route';
import adminRouter from './routes/admin';

const app = express();

// Middleware
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: '1mb' }));

// Request logging
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// Routes
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', version: '0.1.0' });
});

app.use('/api/styles', stylesRouter);
app.use('/api/generate', generateRouter);
app.use('/api/admin', adminRouter);

// Global error handler (must be last)
app.use(errorHandler);

// Start
async function start() {
  await initDb();
  await seedDatabase();

  app.listen(config.port, () => {
    console.log(`Beat Inspiration server running on http://localhost:${config.port}`);
    console.log(`Environment: ${config.nodeEnv}`);
  });
}

start().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

export default app;
