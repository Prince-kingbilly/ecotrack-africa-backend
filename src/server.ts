import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { execute } from './db/mysql';
import authRoutes from './routes/auth';
import reportsRoutes from './routes/reports';
import usersRoutes from './routes/users';
import classifyRoutes from './routes/classify';
import adminRoutes from './routes/admin';
import treesRoutes from './routes/trees';
import { authMiddleware } from './middleware/auth';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);

console.log('CORS allowed origins:', allowedOrigins);

app.use(cors({
  origin: (origin, callback) => {
    // allow non-browser clients (no origin header) and same-origin requests
    if (!origin) {
      return callback(null, true);
    }

    // direct match
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    // support wildcard
    if (allowedOrigins.includes('*')) {
      return callback(null, true);
    }

    console.warn('CORS rejected origin:', origin);
    return callback(new Error('CORS policy does not allow this origin'), false);
  },
  credentials: true,
  optionsSuccessStatus: 204,
  preflightContinue: false,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static uploads
app.use('/uploads', express.static('./uploads'));

// DB connection check
app.get('/health', async (req, res) => {
  try {
    const [rows] = await execute<{ healthy: number }[]>('SELECT 1 as healthy');
    res.json({ healthy: true, db: rows[0].healthy });
  } catch (error) {
    res.status(500).json({ healthy: false, error: 'DB connection failed' });
  }
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/auth', authRoutes); // optional compatibility for old paths
app.use('/api/reports', authMiddleware, reportsRoutes);
app.use('/api/users', authMiddleware, usersRoutes);
app.use('/api/admin', authMiddleware, adminRoutes); // Admin routes with auth check
app.use('/api/classify', classifyRoutes); // Public for guest classification
app.use('/api/trees', authMiddleware, treesRoutes);

// 404
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Not found' });
});

const startServer = async () => {
  try {
    await execute('SELECT 1');
    console.log('✅ MySQL connected');
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`📊 Health: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error('Server failed to start:', error);
    process.exit(1);
  }
};

startServer();

export default app;
