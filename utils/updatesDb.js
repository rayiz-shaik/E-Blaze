// ═══════════════════════════════════════════════════════════════
// updatesDb.js — Updates, Notices & Announcements Database
// File: updates.json
// ═══════════════════════════════════════════════════════════════

const fs   = require('fs');
const path = require('path');

const UPDATES_PATH = path.join(__dirname, '..', 'updates.json');

function readUpdates() {
  if (!fs.existsSync(UPDATES_PATH)) {
    const empty = { updates: [] };
    fs.writeFileSync(UPDATES_PATH, JSON.stringify(empty, null, 2));
    return empty;
  }
  try   { return JSON.parse(fs.readFileSync(UPDATES_PATH, 'utf-8')); }
  catch { return { updates: [] }; }
}

function writeUpdates(data) {
  fs.writeFileSync(UPDATES_PATH, JSON.stringify(data, null, 2));
}

function nowIST() {
  return new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day:'2-digit', month:'2-digit', year:'numeric',
    hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:true,
  }) + ' IST';
}

// ── Add new update/notification ──────────────────────────────
function addUpdate({ category, title, body, postedBy, postedByRole, pinned }) {
  const db  = readUpdates();
  const id  = `UPD-${Date.now()}`;
  const upd = {
    id,
    category:    category || 'General',   // General | Event | Workshop | Schedule | Result
    title:       title    || '',
    body:        body     || '',
    postedBy:    postedBy || 'Admin',
    postedByRole: postedByRole || 'admin', // admin | coordinator | organizer
    pinned:      pinned === true,
    createdAt:   nowIST(),
    editedAt:    null,
  };
  db.updates.unshift(upd);   // newest first
  writeUpdates(db);
  return upd;
}

// ── Edit existing update ──────────────────────────────────────
function editUpdate(id, { title, body, category, pinned }) {
  const db  = readUpdates();
  const idx = db.updates.findIndex(u => u.id === id);
  if (idx === -1) return null;
  if (title    !== undefined) db.updates[idx].title    = title;
  if (body     !== undefined) db.updates[idx].body     = body;
  if (category !== undefined) db.updates[idx].category = category;
  if (pinned   !== undefined) db.updates[idx].pinned   = pinned;
  db.updates[idx].editedAt = nowIST();
  writeUpdates(db);
  return db.updates[idx];
}

// ── Delete update ─────────────────────────────────────────────
function deleteUpdate(id) {
  const db  = readUpdates();
  const idx = db.updates.findIndex(u => u.id === id);
  if (idx === -1) return false;
  db.updates.splice(idx, 1);
  writeUpdates(db);
  return true;
}

// ── Get all updates (newest first, pinned on top) ─────────────
function getAllUpdates() {
  const db = readUpdates();
  const pinned   = db.updates.filter(u => u.pinned);
  const unpinned = db.updates.filter(u => !u.pinned);
  return [...pinned, ...unpinned];
}

// ── Get latest N updates (for notification badge) ────────────
function getLatestUpdates(n) {
  return getAllUpdates().slice(0, n || 5);
}

module.exports = {
  addUpdate, editUpdate, deleteUpdate,
  getAllUpdates, getLatestUpdates,
};