// ═══════════════════════════════════════════════════════════════
// db.js — JSON file database
// Key design: IDs are only assigned after PAYMENT is confirmed.
// Pending registrations use a temp ID (never shown to participant).
// This means counter only counts real paid participants.
// ═══════════════════════════════════════════════════════════════
const fs     = require('fs');
const path   = require('path');
const config = require('../config/config');
const DB_PATH = path.join(__dirname, '..', 'registrations.json');

// IST timestamp: India Standard Time = UTC + 5:30
function nowIST() {
  return new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day:'2-digit', month:'2-digit', year:'numeric',
    hour:'2-digit', minute:'2-digit', second:'2-digit',
    hour12: true,
  }) + ' IST';
}


function readDB() {
  if (!fs.existsSync(DB_PATH)) {
    const empty = { counter: 0, registrations: [] };
    fs.writeFileSync(DB_PATH, JSON.stringify(empty, null, 2));
    return empty;
  }
  try   { return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8')); }
  catch { return { counter: 0, registrations: [] }; }
}
function writeDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

// Temp ID for pending registrations — never shown to participant
function generateTempId() {
  return `TEMP-${Date.now()}-${Math.random().toString(36).slice(2,7)}`;
}

// Permanent sequential ID assigned only when payment is confirmed
function assignPermanentId() {
  const db = readDB();
  db.counter = (db.counter || 0) + 1;
  const id = `${config.idPrefix}-${String(db.counter).padStart(4,'0')}`;
  writeDB(db);
  return id;
}

function saveRegistration(data) {
  const db = readDB();
  db.registrations.push(data);
  writeDB(db);
}

function findById(id) {
  return readDB().registrations.find(r => r.registrationId === id) || null;
}

function findByEmail(email) {
  return readDB().registrations.find(
    r => r.email.toLowerCase() === email.toLowerCase()
  ) || null;
}

// markPaid: assigns permanent ID, marks paid, returns updated record
function markPaid(tempId, transactionRef) {
  const db  = readDB();
  const idx = db.registrations.findIndex(r => r.registrationId === tempId);
  if (idx === -1) return null;

  const permanentId = assignPermanentId(); // increments counter + writes counter
  const db2 = readDB();                   // re-read after counter write
  const idx2 = db2.registrations.findIndex(r => r.registrationId === tempId);
  if (idx2 === -1) return null;

  db2.registrations[idx2].registrationId = permanentId;
  db2.registrations[idx2].paymentStatus  = 'paid';
  db2.registrations[idx2].transactionRef = transactionRef;
  db2.registrations[idx2].paidAt         = nowIST();
  writeDB(db2);
  return db2.registrations[idx2];
}

// cancelRegistration: removes participant record completely, returns it for email
function cancelRegistration(registrationId) {
  const db  = readDB();
  const idx = db.registrations.findIndex(r => r.registrationId === registrationId);
  if (idx === -1) return null;
  const [removed] = db.registrations.splice(idx, 1);
  writeDB(db);
  return removed;
}

// updateRegistration: edits specific fields on an existing record, returns updated record
// Only the fields passed in `fields` are changed — everything else stays untouched.
function updateRegistration(registrationId, fields) {
  const db  = readDB();
  const idx = db.registrations.findIndex(r => r.registrationId === registrationId);
  if (idx === -1) return null;
  // Merge only the provided fields — never overwrite registrationId, paymentStatus, etc.
  // Scalar fields — stored as strings
  const SCALAR_FIELDS = [
    'name', 'rollNumber', 'email', 'phone',
    'college', 'department', 'yearOfStudy', 'gender',
    'accommodation', 'heardVia', 'passType', 'transactionRef',
  ];
  SCALAR_FIELDS.forEach(key => {
    if (fields[key] !== undefined && fields[key] !== null) {
      db.registrations[idx][key] = String(fields[key]).trim();
    }
  });
  // Array fields — events and workshops
  if (Array.isArray(fields.events))    db.registrations[idx].events    = fields.events;
  if (Array.isArray(fields.workshops)) db.registrations[idx].workshops = fields.workshops;
  // Numeric fields
  if (fields.totalFee !== undefined && !isNaN(Number(fields.totalFee))) {
    db.registrations[idx].totalFee = Number(fields.totalFee);
  }
  writeDB(db);
  return db.registrations[idx];
}

// Admin: only paid registrations shown
function getAllRegistrations() {
  return readDB().registrations.filter(r => r.paymentStatus === 'paid');
}

function getSummary() {
  const all  = readDB().registrations;
  const paid = all.filter(r => r.paymentStatus === 'paid');
  const rev  = paid.reduce((s,r) => s + (r.totalFee || 0), 0);
  return {
    total:        paid.length,
    paid:         paid.length,
    pending:      all.filter(r => r.paymentStatus === 'pending').length,
    totalRevenue: rev,
  };
}

module.exports = {
  generateTempId, assignPermanentId,
  saveRegistration, findById, findByEmail,
  markPaid, cancelRegistration, updateRegistration,
  getAllRegistrations, getSummary,
};