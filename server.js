// ═══════════════════════════════════════════════════════════════
// server.js — E-Blaze 2K26
// Hostinger-compatible:
//  • Uses process.env.PORT (required on Hostinger)
//  • Global error handler so one bad request never crashes server
//  • keepAliveTimeout prevents Hostinger load-balancer disconnects
//  • unhandledRejection + uncaughtException — logs but never exits
// ═══════════════════════════════════════════════════════════════
require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/api', require('./routes/registration'));
app.use('/api/portal', require('./routes/portal'));

// Health check — Hostinger pings this to confirm the app is alive
app.get('/health', (_req, res) => res.json({
  status: 'ok',
  time:   new Date().toISOString(),
  uptime: Math.floor(process.uptime()) + 's',
  memory: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + 'MB',
}));

// Serve index.html for all non-API routes (SPA fallback)
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'), err => {
    if (err) res.status(404).send('Not found');
  });
});

// Global error handler — catches any thrown error inside a route
// Without this, Express would crash the process on unhandled errors
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('Route error:', err.message || err);
  res.status(500).json({ success: false, message: 'Internal server error.' });
});

// Start listening
const server = app.listen(PORT, () => {
  console.log('\n⚡ E-BLAZE 2K26 · Running on port', PORT);
  console.log('   Gmail :', process.env.GMAIL_USER  || '⚠  Not set');
  console.log('   Admin :', process.env.ADMIN_EMAIL || '⚠  Not set');
  console.log('   UPI   :', process.env.UPI_ID      || '⚠  Not set\n');
});

// Prevents Hostinger load-balancer from cutting idle connections (causes 503)
server.keepAliveTimeout = 65000;  // must be > 60s
server.headersTimeout   = 66000;  // must be > keepAliveTimeout

// Log promise rejections — never exit the process
process.on('unhandledRejection', reason => console.error('Unhandled Rejection:', reason));

// Log uncaught exceptions — never exit the process
process.on('uncaughtException', err => console.error('Uncaught Exception:', err.message));