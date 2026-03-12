// ═══════════════════════════════════════════════════════════════
// db.js — Simple JSON file database
// Stores all registrations in registrations.json
// IDs: EB26-0001, EB26-0002, EB26-0003 ...
// ═══════════════════════════════════════════════════════════════

const fs   = require('fs');
const path = require('path');
const config = require('../config/config');

const DB_PATH = path.join(__dirname, '..', 'registrations.json');

// ── Read database ─────────────────────────────────────────────
function readDB() {
  if (!fs.existsSync(DB_PATH)) {
    const empty = { counter: 0, registrations: [] };
    fs.writeFileSync(DB_PATH, JSON.stringify(empty, null, 2));
    return empty;
  }
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
  } catch {
    return { counter: 0, registrations: [] };
  }
}

// ── Write database ────────────────────────────────────────────
function writeDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

// ── Generate next sequential ID: EB26-0001, EB26-0002 ... ────
function generateId() {
  const db = readDB();
  db.counter = (db.counter || 0) + 1;
  const padded = String(db.counter).padStart(4, '0');
  const id = `${config.idPrefix}-${padded}`;   // e.g. EB26-0001
  writeDB(db);
  return id;
}

// ── Save new registration ─────────────────────────────────────
function saveRegistration(data) {
  const db = readDB();
  db.registrations.push(data);
  writeDB(db);
}

// ── Find by registration ID ───────────────────────────────────
function findById(registrationId) {
  const db = readDB();
  return db.registrations.find(r => r.registrationId === registrationId) || null;
}

// ── Find by email ─────────────────────────────────────────────
function findByEmail(email) {
  const db = readDB();
  return db.registrations.find(
    r => r.email.toLowerCase() === email.toLowerCase()
  ) || null;
}

// ── Mark registration as paid ─────────────────────────────────
function markPaid(registrationId, transactionRef) {
  const db = readDB();
  const idx = db.registrations.findIndex(r => r.registrationId === registrationId);
  if (idx === -1) return null;
  db.registrations[idx].paymentStatus  = 'paid';
  db.registrations[idx].transactionRef = transactionRef;
  db.registrations[idx].paidAt         = new Date().toISOString();
  writeDB(db);
  return db.registrations[idx];
}

// ── Get all registrations (for admin) ────────────────────────
function getAllRegistrations() {
  const db = readDB();
  return db.registrations;
}

// ── Summary stats for admin ───────────────────────────────────
function getSummary() {
  const db   = readDB();
  const all  = db.registrations;
  const paid = all.filter(r => r.paymentStatus === 'paid');
  const total = paid.reduce((sum, r) => sum + (r.totalFee || 0), 0);
  return {
    total:       all.length,
    paid:        paid.length,
    pending:     all.length - paid.length,
    totalRevenue: total,
    counter:     db.counter,
  };
}

module.exports = {
  generateId,
  saveRegistration,
  findById,
  findByEmail,
  markPaid,
  getAllRegistrations,
  getSummary,
};