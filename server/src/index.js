import podcastRoutes from './routes/podcasts.js';
import {startPodcastWorker,stopPodcastWorker} from './services/podcastStudio.js';
import { adminKenyaRouter, studentKenyaRouter } from './routes/kenyaCaseSeries.js';
import { startBookGenerationWorker, stopBookGenerationWorker } from './services/bookGenerationService.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import {createRateLimits} from './middleware/rateLimits.js';
import path from 'path';
import { fileURLToPath } from 'url';
import 'dotenv/config';

import { pool } from './config/database.js';
import { logger } from './utils/logger.js';

import authRoutes from './routes/auth.js';
import assessmentRoutes from './routes/assessments.js';
import worksheetRoutes from './routes/worksheets.js';
import flashcardRoutes from './routes/flashcards.js';
import graphicRoutes from './routes/graphics.js';
import clinicalReferenceCardRoutes from './routes/clinicalReferenceCards.js';
import assignmentWorkflowRoutes from './routes/assignmentWorkflow.js';
import simulationEngineRoutes from './routes/simulationEngine.js';
import simulationCapsuleRoutes from './routes/simulationCapsules.js';
import logbookRoutes from './routes/logbook.js';
import videoRoutes from './routes/videos.js';
import groupRoutes from './routes/groups.js';
import paymentRoutes from './routes/payments.js';
import institutionRoutes from './routes/institutions.js';
import userRoutes from './routes/users.js';
import adminRoutes from './routes/admin.js';
import analyticsRoutes from './routes/analytics.js';
import elibraryRoutes from './routes/elibrary.js';
import researchRoutes from './routes/research.js';
import alertRoutes from './routes/alerts.js';
import notificationRoutes from './routes/notifications.js';
import contentRoutes from './routes/content.js';
import publishedContentRoutes from './routes/publishedContent.js';
import subscriptionRoutes from './routes/subscriptions.js';
import practicalVideoRoutes from './routes/practicalVideos.js';
import clinicalRotationRoutes from './routes/clinicalRotations.js';
import communicationRoutes from './routes/communications.js';
import proctoredExamRoutes from './routes/proctoredExams.js';
import kenyaEmsRoutes from './routes/kenyaEms.js';
import mockPreTestRoutes from './routes/mockPreTest.js';
import aiGeneratorRoutes from './routes/aiGenerator.js';
import medprohubEmsRoutes from './routes/medprohubEms.js';
import questionBankRoutes from './routes/questionBank.js';
import studentNotesRoutes from './routes/studentNotes.js';
import plannerRoutes from './routes/planner.js';

function assertRequiredEnv() {
  const missing = ['DATABASE_URL', 'JWT_SECRET'].filter((key) => !process.env[key]);
  if (missing.length) {
    logger.error(`Missing required environment variable(s): ${missing.join(', ')}. Refusing to start.`);
    process.exit(1);
  }
  if (process.env.NODE_ENV === 'production' && process.env.JWT_SECRET.startsWith('change-me')) {
    logger.error('JWT_SECRET is still the placeholder value from .env.example. Set a real random secret before running in production.');
    process.exit(1);
  }
}
assertRequiredEnv();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = process.env.PORT || 5000;

app.set('trust proxy', 1);

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
app.use(compression());

const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('Not allowed by CORS'));
    },
  })
);

const {apiLimiter,loginLimiter,registrationLimiter,paymentLimiter}=createRateLimits();
app.use('/api',apiLimiter);
app.use('/api/auth/login',loginLimiter);
app.use('/api/auth/register',registrationLimiter);
app.use('/api/payments/purchase',paymentLimiter);
app.use('/api/payments/subscribe',paymentLimiter);

app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

pool.connect((err, client, release) => {
  if (err) {
    logger.error('Database connection error:', err.message);
    return;
  }
  logger.info('Database connected successfully.');
  release();
});

app.get('/api/test', (_req, res) => {
  res.json({ message: 'MedPro API is working!', time: new Date().toISOString(), version: '2.0.0' });
});
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/assessments', assessmentRoutes);
app.use('/api/worksheets', worksheetRoutes);
app.use('/api/flashcards', flashcardRoutes);
app.use('/api/graphics', graphicRoutes);
app.use('/api/clinical-reference-cards', clinicalReferenceCardRoutes);
app.use('/api/assignment-workflow', assignmentWorkflowRoutes);
app.use('/api/simulations', simulationEngineRoutes);
app.use('/api/simulation-capsules', simulationCapsuleRoutes);
app.use('/api/logbook', logbookRoutes);
app.use('/api/videos', videoRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/institutions', institutionRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/elibrary', elibraryRoutes);
app.use('/api/research', researchRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/published-content', publishedContentRoutes);
app.use('/api/podcasts',podcastRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/practical-videos', practicalVideoRoutes);
app.use('/api/clinical-rotations', clinicalRotationRoutes);
app.use('/api/communications', communicationRoutes);
app.use('/api/proctored-exams', proctoredExamRoutes);
app.use('/api/ai', aiGeneratorRoutes);
app.use('/api/v1', medprohubEmsRoutes);
app.use('/api', questionBankRoutes);
app.use('/api/student-notes', studentNotesRoutes);
app.use('/api/planner', plannerRoutes);
// Kenya EMS: content is hard-coded in React/backend data files (no DB-backed
// case content) -- this route only serves per-student progress (case number,
// score, lock/complete status). See server/src/models/KenyaEmsProgress.js.
app.use('/api/kenya-ems', kenyaEmsRoutes);

// Exams -> MCQ -> Mock Pre-Test: separate, additive practice-exam feature.
// Does not read/write the existing mcq_modules/mcq_questions tables used by
// /api/assessments -- the formal MCQ exam system is untouched.
app.use('/api/admin/kenya-cases',adminKenyaRouter);
app.use('/api/kenya-cases',studentKenyaRouter);
app.use('/api/mock-pretest', mockPreTestRoutes);

app.use((req, res) => {
  res.status(404).json({ error: `No route for ${req.method} ${req.originalUrl}` });
});

app.use((err, _req, res, _next) => {
  logger.error(err.stack || err.message);
  if (err.code === '23505') return res.status(409).json({ error: 'That record already exists.' });
  if (err.code === '23503') return res.status(400).json({ error: 'Related record not found.' });
  res.status(err.status || 500).json({ error: err.publicMessage || 'Something went wrong on our end.' });
});

// Do not report healthy while required Question Bank columns are missing.
const { ensureQuestionBankSchema } = await import('./services/questionBankSchema.js');
await ensureQuestionBankSchema();
startBookGenerationWorker();
startPodcastWorker();

const server = app.listen(port, () => {
  logger.info(`MedPro Server running on port ${port}`);
  logger.info(`   http://localhost:${port}`);
  logger.info(`   Test: http://localhost:${port}/api/test`);
});

function shutdown(signal) {
  stopBookGenerationWorker();
  stopPodcastWorker();
  logger.info(`${signal} received, shutting down gracefully...`);
  server.close(async () => {
    try {
      await pool.end();
    } catch (err) {
      logger.error('Error closing database pool:', err.message);
    }
    logger.info('Shutdown complete.');
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection:', reason);
});
process.on('uncaughtException', (err) => {
  logger.error('Uncaught exception:', err.stack || err.message);
  process.exit(1);
});

export default app;
