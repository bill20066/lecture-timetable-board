// The Express app: middleware, API routes, and serving the built React app.
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const authRoutes = require('./routes/auth');
const courseRoutes = require('./routes/courses');
const timetableRoutes = require('./routes/timetable');
const announcementRoutes = require('./routes/announcements');
const eventRoutes = require('./routes/events');
const adminRoutes = require('./routes/admin');
const pushRoutes = require('./routes/push');
const repCodeRoutes = require('./routes/repCodes');
const departmentRoutes = require('./routes/departments');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Accept JSON bodies up to 100kb (malformed JSON is answered by the error handler).
app.use(express.json({ limit: '100kb' }));

// Requests without a JSON body still get an empty object instead of undefined.
app.use((req, res, next) => {
  if (!req.body) req.body = {};
  next();
});

// Allow the frontend origin(s) listed in CLIENT_URL (comma separated).
// With no CLIENT_URL set (local dev behind the Vite proxy) any origin is fine.
const origins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
app.use(cors(origins.length ? { origin: origins } : {}));

// Simple health check.
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// API routes.
app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/timetable', timetableRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/push', pushRoutes);
app.use('/api/rep-codes', repCodeRoutes);
app.use('/api/departments', departmentRoutes);

// Serve the built React app from client/dist when it exists (one-service hosting).
const clientDist = path.resolve(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));

  // Any non-/api GET returns index.html so React Router deep links work.
  // Plain middleware, not a wildcard route string (keeps /api untouched).
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      return res.sendFile(path.join(clientDist, 'index.html'));
    }
    next();
  });
}

// 404 for everything no route answered, then the central error handler.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
