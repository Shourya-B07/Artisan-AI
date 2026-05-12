import dotenv from 'dotenv';
dotenv.config(); // Port 3001 reset for user terminal

import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { connectDB, isMongoConnected } from './config/database';
import marketRoutes from './routes/market';
import contactRoutes from './routes/contacts';
import automationRoutes from './routes/automation';
import storytellingRoutes from './routes/storytelling';
import authRoutes from './routes/auth';
import translateRoutes from './routes/translate';
import messageRoutes from './routes/messages';
import { handleUploadErrors } from './middleware/fileUpload';
import { requireContextMiddleware } from './middleware/context';

const app = express();
const PORT = process.env.PORT || 5000;

// ---------------------------------------------------------------------------
// CORS — driven entirely by environment
// ---------------------------------------------------------------------------
function getAllowedOrigins(): string[] {
  const allowed: string[] = [];
  const frontendUrl = process.env.FRONTEND_URL?.trim();
  if (frontendUrl) allowed.push(frontendUrl.replace(/\/$/, ''));

  const extra = process.env.CORS_ALLOWED_ORIGINS?.trim();
  if (extra) {
    for (const o of extra.split(',')) {
      const trimmed = o.trim().replace(/\/$/, '');
      if (trimmed) allowed.push(trimmed);
    }
  }
  return Array.from(new Set(allowed));
}

const allowedOrigins = getAllowedOrigins();

const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser clients (no Origin header)
    if (!origin) return callback(null, true);

    // In non-production, allow any origin unless explicitly restricted.
    if (process.env.NODE_ENV !== 'production' && allowedOrigins.length === 0) {
      return callback(null, true);
    }

    const normalized = origin.replace(/\/$/, '');
    if (allowedOrigins.includes(normalized)) return callback(null, true);
    return callback(new Error('CORS: origin not allowed'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Context-Id'],
  optionsSuccessStatus: 204,
};
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginEmbedderPolicy: false,
  })
);

app.use(morgan('combined'));

// Body parsers (increased for file uploads)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ---------------------------------------------------------------------------
// Health check — truthful about database state
// ---------------------------------------------------------------------------
app.get('/api/health', (_req, res) => {
  const dbConnected = isMongoConnected();
  const contextsConfigured =
    !!process.env.CONTEXTS_JSON ||
    Object.keys(process.env).some((k) => k.startsWith('CONTEXT_') && k.includes('_GOOGLE_'));

  if (!dbConnected) {
    return res.status(503).json({
      success: false,
      error: {
        code: 'SERVICE_DEGRADED',
        message: 'Server is degraded — database not connected',
        details: { database: 'disconnected' },
      },
    });
  }

  return res.status(200).json({
    success: true,
    data: {
      timestamp: new Date().toISOString(),
      services: {
        database: 'connected',
        contexts: contextsConfigured ? 'configured' : 'not configured',
      },
    },
  });
});

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------
// Enforce Context on all API routes except health.
app.use('/api', (req, res, next) => {
  if (req.path === '/health') return next();
  return requireContextMiddleware(req, res, next);
});

app.use('/api/auth', authRoutes);
app.use('/api/market', marketRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/automation', automationRoutes);
app.use('/api/storytelling', storytellingRoutes);
app.use('/api/translate', translateRoutes);
app.use('/api/messages', messageRoutes);

// ---------------------------------------------------------------------------
// Error handling
// ---------------------------------------------------------------------------
app.use(handleUploadErrors);

app.use(
  (err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Global error handler:', err.stack);

    if (err.name === 'ValidationError') {
      res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: err.message },
      });
      return;
    }
    if (err.name === 'CastError') {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_ID', message: 'Invalid ID format' },
      });
      return;
    }
    if (err.code === 11000) {
      res.status(409).json({
        success: false,
        error: { code: 'DUPLICATE', message: 'Resource already exists' },
      });
      return;
    }

    res.status(err.status || 500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: err.message || 'Internal Server Error',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
      },
    });
  }
);

// ---------------------------------------------------------------------------
// Static Files & Client-side Routing
// ---------------------------------------------------------------------------
console.log(`[Deployment] Mode: ${process.env.NODE_ENV}`);

if (process.env.NODE_ENV === 'production') {
  const buildPath = path.join(__dirname, '../../frontend/build');
  console.log(`[Deployment] Serving static files from: ${buildPath}`);
  
  const fs = require('fs');
  if (!fs.existsSync(buildPath)) {
    console.error(`[Deployment] ERROR: Frontend build directory NOT FOUND at ${buildPath}`);
  }

  app.use(express.static(buildPath));

  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
      const indexPath = path.join(buildPath, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Frontend index.html not found. Deployment configuration error.');
      }
    } else {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: `API Route ${req.originalUrl} not found` },
      });
    }
  });
} else {
  // 404 for development
  app.use('*', (req, res) => {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: `Route ${req.originalUrl} not found` },
    });
  });
}

// ---------------------------------------------------------------------------
// Startup
// ---------------------------------------------------------------------------
const startServer = async () => {
  try {
    const hasMongoUri = !!process.env.MONGODB_URI;
    if (!hasMongoUri) {
      if (process.env.NODE_ENV === 'production') {
        throw new Error('MONGODB_URI environment variable is not set.');
      }
      console.warn('MONGODB_URI is not set; starting server without database connection.');
    } else {
      try {
        await connectDB();
      } catch (err) {
        if (process.env.NODE_ENV === 'production') throw err;
        console.warn('Database connection failed; starting server in degraded mode.', err);
      }
    }
    app.listen(PORT, () => {
      console.log(`ArtisanAI Backend running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start only when executed directly (keeps tests clean).
// eslint-disable-next-line @typescript-eslint/no-var-requires
if (require.main === module) {
  startServer();
}

export default app; // for testing