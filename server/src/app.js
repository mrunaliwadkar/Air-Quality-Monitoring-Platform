const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const AppError = require('./utils/AppError');
const globalErrorHandler = require('./middlewares/error.middleware');

// Routes imports
const authRouter = require('./routes/auth.routes');
const deviceRouter = require('./routes/device.routes');
const ingestRouter = require('./routes/ingest.routes');
const metricRouter = require('./routes/metric.routes');
const alertRouter = require('./routes/alert.routes');
const analyticsRouter = require('./routes/analytics.routes');

const app = express();

// 1) Global Middlewares
// Set security HTTP headers
app.use(helmet());

// Implement CORS
app.use(cors({
  origin: '*', // Customize/lock down this in production settings
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Device-Token'],
}));

// Body parser, reading data from body into req.body
app.use(express.json({ limit: '10kb' }));

// 2) Routes Mounting
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/devices', deviceRouter);
app.use('/api/v1/ingest', ingestRouter);
app.use('/api/v1/metrics', metricRouter);
app.use('/api/v1/alerts', alertRouter);
app.use('/api/v1/analytics', analyticsRouter);

// 3) Handling Unhandled Routes
app.all('*', (req, res, next) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404));
});

// 4) Global Error Handling Middleware
app.use(globalErrorHandler);

module.exports = app;
