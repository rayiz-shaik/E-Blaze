// ═══════════════════════════════════════════════════════════════
// server.js — E-Blaze 2K26 Backend
// Run: npm start   (or npm run dev for auto-restart)
// ═══════════════════════════════════════════════════════════════

require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ────────────────────────────────────────────────
app.use(cors({ origin: process.env.FRONTEND_URL || '*' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Serve frontend files ──────────────────────────────────────
// Copy your frontend files into the `public/` folder
app.use(express.static(path.join(__dirname, 'public')));

// ── API Routes ────────────────────────────────────────────────
app.use('/api', require('./routes/registration'));

// ── Health check ──────────────────────────────────────────────
app.get('/health', (req, res) => res.json({ status: 'ok', event: 'E-Blaze 2K26', time: new Date() }));

// ── Fallback — serve index.html for unknown routes ────────────
app.get('*', (req, res) => {
  const indexPath = path.join(__dirname, 'public', 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) res.status(404).send('Not found');
  });
});

// ── Start ─────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log('');
  console.log('⚡ ═══════════════════════════════════════════');
  console.log('   E-BLAZE 2K26 — Backend Server Started');
  console.log('   EEESA · SVUCE, Tirupati');
  console.log(`   Running on: http://localhost:${PORT}`);
  console.log('   ─────────────────────────────────────────');
  console.log(`   UPI ID   : ${process.env.UPI_ID || '⚠️  Not set in .env'}`);
  console.log(`   Gmail    : ${process.env.GMAIL_USER || '⚠️  Not set in .env'}`);
  console.log(`   Admin    : ${process.env.ADMIN_EMAIL || '⚠️  Not set in .env'}`);
  console.log('⚡ ═══════════════════════════════════════════');
  console.log('');
});