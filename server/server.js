const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { initDb } = require('./config/initDb');
require('./jobs/scheduler');
const authRoutes = require('./routes/auth');
const tantrumEventRoutes = require('./routes/tantrumEvents');
const reflectionRoutes = require('./routes/reflections');
const reportRoutes = require('./routes/reports');
const notificationRoutes = require('./routes/notifications');

dotenv.config();

const app = express();

app.set('trust proxy', 1);

// Basic hardening
app.use(helmet());
app.use(
  cors({
    origin: (origin, cb) => cb(null, true), // MVP: allow all; tighten in production
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json({ limit: '2mb' }));

// Rate limiting (global)
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
  })
);

// Enforce HTTPS-only in production (behind proxy)
app.use((req, res, next) => {
  if (process.env.NODE_ENV === 'production') {
    const proto = req.headers['x-forwarded-proto'] || (req.secure ? 'https' : 'http');
    if (proto !== 'https') {
      return res.status(403).json({ success: false, message: 'HTTPS required' });
    }
  }
  next();
});

// Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});
app.use('/api/auth', authRoutes);
app.use('/api/tantrum-events', tantrumEventRoutes);
app.use('/api/reflections', reflectionRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/notifications', notificationRoutes);

// Global Error Handler (Place after routes)
app.use((err, req, res, next) => {
  console.error("Global Error Handler:", err.stack);
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Something went wrong on the server.';
  res.status(statusCode).json({
    success: false,
    status: statusCode,
    message: message,
  });
});

const PORT = process.env.PORT || 5001;
initDb()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT} and accessible on LAN`);
    });
  })
  .catch((e) => {
    console.error("Failed to initialize database:", e);
    process.exit(1);
  });
  
//app.listen(PORT, () => console.log(`Server running on port ${PORT}`));