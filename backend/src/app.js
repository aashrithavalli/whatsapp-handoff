require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const webhookRoutes = require('./routes/webhook');
const conversationRoutes = require('./routes/conversations');
const agentRoutes = require('./routes/agents');
const adminRoutes = require('./routes/admin');

const app = express();

// Security headers
app.use(helmet());

// CORS — only allow frontend domain
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests' } }
});
app.use('/api/', limiter);

// Raw body needed for webhook HMAC verification
app.use('/webhook', express.raw({ type: 'application/json' }));

// JSON body for all other routes
app.use(express.json());

// Routes
app.use('/webhook', webhookRoutes);
app.use('/api/v1/conversations', conversationRoutes);
app.use('/api/v1/agents', agentRoutes);
app.use('/api/v1', adminRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Route not found' } });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('[error]', err.message);
  res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'An error occurred' } });
});

module.exports = app;
