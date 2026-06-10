// ═══════════════════════════════════════════════════════════════
// portalController.js — Scores Portal, Updates, Participant Login
// ═══════════════════════════════════════════════════════════════
require('dotenv').config();
const scoresDb   = require('../utils/scoresDb');
const updatesDb  = require('../utils/updatesDb');
const db         = require('../utils/db');
const config     = require('../config/config');
const { generateParticipantQR } = require('../utils/qrGenerator');
const { participantEmail }      = require('../utils/emailTemplates');
const transporter = require('../utils/mailer');

// ── Auth helpers ──────────────────────────────────────────────
// Roles and their secret keys (all from .env)
function checkAuth(secret, allowedRoles) {
  const roles = {
    admin:       process.env.ADMIN_SECRET,
    coordinator: process.env.COORDINATOR_SECRET,
    organizer:   process.env.ORGANIZER_SECRET,
  };
  for (const role of allowedRoles) {
    if (roles[role] && secret === roles[role]) return role;
  }
  return null;
}

function nowIST() {
  return new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day:'2-digit', month:'2-digit', year:'numeric',
    hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:true,
  }) + ' IST';
}

// ═══════════════════════════════════════════════════════════════
// AUTH
// ═══════════════════════════════════════════════════════════════

// POST /api/portal/login  — coordinators / organizers / admin
function portalLogin(req, res) {
  const { secret } = req.body;
  if (!secret) return res.status(400).json({ success: false, message: 'Secret required.' });
  const role = checkAuth(secret, ['admin', 'coordinator', 'organizer']);
  if (!role) return res.status(401).json({ success: false, message: 'Invalid credentials.' });
  res.json({ success: true, role });
}

// POST /api/portal/participant-login  — participants log in with regId + email
function participantLogin(req, res) {
  const { registrationId, email } = req.body;
  if (!registrationId?.trim() || !email?.trim()) {
    return res.status(400).json({ success: false, message: 'Registration ID and email are required.' });
  }
  const reg = db.findById(registrationId.trim());
  if (!reg) return res.status(404).json({ success: false, message: 'Registration ID not found.' });
  if (reg.email.toLowerCase() !== email.trim().toLowerCase()) {
    return res.status(401).json({ success: false, message: 'Email does not match this Registration ID.' });
  }
  if (reg.paymentStatus !== 'paid') {
    return res.status(403).json({ success: false, message: 'Registration not confirmed. Please complete payment first.' });
  }
  // Return participant's own data + their results
  const results = scoresDb.getParticipantResults(registrationId.trim());
  const passMap = { spark:'The Spark', pulse:'The Pulse', surge:'The Surge' };
  res.json({
    success: true,
    participant: {
      registrationId: reg.registrationId,
      name:           reg.name,
      email:          reg.email,
      pass:           passMap[reg.passType] || reg.passType,
      college:        reg.college,
      department:     reg.department,
      events:         reg.events || [],
      workshops:      reg.workshops || [],
      accommodation:  reg.accommodation,
    },
    results,
  });
}

// ═══════════════════════════════════════════════════════════════
// SCORES — EVENTS
// ═══════════════════════════════════════════════════════════════

// GET /api/portal/event/:eventName — get all participants + scores for an event
function getEventScores(req, res) {
  const { secret } = req.query;
  const role = checkAuth(secret, ['admin', 'coordinator']);
  if (!role) return res.status(401).json({ success: false, message: 'Unauthorized.' });
  const eventName = decodeURIComponent(req.params.eventName);
  const data = scoresDb.getEventData(eventName);
  res.json({ success: true, eventName, ...data });
}

// GET /api/portal/events/all — list of all events with participant counts
function getAllEventsSummary(req, res) {
  const { secret } = req.query;
  const role = checkAuth(secret, ['admin', 'coordinator']);
  if (!role) return res.status(401).json({ success: false, message: 'Unauthorized.' });
  const allScores = scoresDb.getAllScores();
  const allRegs   = db.getAllRegistrations();
  // Build summary per event
  const allEvents = [
    ...config.events.technical,
    ...config.events.nonTechnical,
    ...config.events.fun,
  ];
  const summary = allEvents.map(name => {
    const data  = allScores.events[name] || { participants: {} };
    const count = Object.keys(data.participants).length;
    const cfg   = scoresDb.getEventConfig(name);
    return { name, participantCount: count, rounds: cfg.rounds, teamEvent: cfg.teamEvent };
  });
  res.json({ success: true, events: summary });
}

// POST /api/portal/event/:eventName/update — update one participant's score/status
function updateEventScore(req, res) {
  const { secret, regId, updates } = req.body;
  const role = checkAuth(secret, ['admin', 'coordinator']);
  if (!role) return res.status(401).json({ success: false, message: 'Unauthorized.' });
  const eventName = decodeURIComponent(req.params.eventName);
  if (!regId || !updates) return res.status(400).json({ success: false, message: 'regId and updates required.' });
  const result = scoresDb.updateEventParticipant(eventName, regId, updates, `${role}`);
  if (!result) return res.status(404).json({ success: false, message: 'Participant not found in this event.' });
  res.json({ success: true, participant: result });
}

// POST /api/portal/event/:eventName/add — add participant to event (spot reg or manual)
function addToEvent(req, res) {
  const { secret, regId } = req.body;
  const role = checkAuth(secret, ['admin', 'coordinator']);
  if (!role) return res.status(401).json({ success: false, message: 'Unauthorized.' });
  const eventName = decodeURIComponent(req.params.eventName);
  const reg = db.findById(regId?.trim());
  if (!reg) return res.status(404).json({ success: false, message: 'Registration not found.' });
  // Add event to their registration record too
  const regs = db.getAllRegistrations();
  // Note: addParticipantToEvent handles the scores side
  const result = scoresDb.addParticipantToEvent(
    reg.registrationId, reg.name, reg.email, reg.phone, reg.college, eventName
  );
  console.log(`➕ Added ${reg.registrationId} to event: ${eventName}`);
  res.json({ success: true, participant: result });
}

// POST /api/portal/event/:eventName/remove — remove participant from event
function removeFromEvent(req, res) {
  const { secret, regId } = req.body;
  const role = checkAuth(secret, ['admin', 'coordinator']);
  if (!role) return res.status(401).json({ success: false, message: 'Unauthorized.' });
  const eventName = decodeURIComponent(req.params.eventName);
  const ok = scoresDb.removeParticipantFromEvent(eventName, regId?.trim());
  if (!ok) return res.status(404).json({ success: false, message: 'Not found.' });
  res.json({ success: true, message: `Removed ${regId} from ${eventName}` });
}

// ═══════════════════════════════════════════════════════════════
// SCORES — WORKSHOPS
// ═══════════════════════════════════════════════════════════════

// GET /api/portal/workshop/:workshopName — get all participants in a workshop
function getWorkshopData(req, res) {
  const { secret } = req.query;
  const role = checkAuth(secret, ['admin', 'coordinator', 'organizer']);
  if (!role) return res.status(401).json({ success: false, message: 'Unauthorized.' });
  const wsName = decodeURIComponent(req.params.workshopName);
  const data   = scoresDb.getWorkshopData(wsName);
  res.json({ success: true, workshopName: wsName, ...data });
}

// POST /api/portal/workshop/:workshopName/update — update one participant's progress
function updateWorkshopProgress(req, res) {
  const { secret, regId, updates } = req.body;
  const role = checkAuth(secret, ['admin', 'coordinator', 'organizer']);
  if (!role) return res.status(401).json({ success: false, message: 'Unauthorized.' });
  const wsName = decodeURIComponent(req.params.workshopName);
  if (!regId || !updates) return res.status(400).json({ success: false, message: 'regId and updates required.' });
  const result = scoresDb.updateWorkshopParticipant(wsName, regId, updates, role);
  if (!result) return res.status(404).json({ success: false, message: 'Participant not found.' });
  res.json({ success: true, participant: result });
}

// POST /api/portal/workshop/:workshopName/add
function addToWorkshop(req, res) {
  const { secret, regId } = req.body;
  const role = checkAuth(secret, ['admin', 'coordinator', 'organizer']);
  if (!role) return res.status(401).json({ success: false, message: 'Unauthorized.' });
  const wsName = decodeURIComponent(req.params.workshopName);
  const reg = db.findById(regId?.trim());
  if (!reg) return res.status(404).json({ success: false, message: 'Registration not found.' });
  const result = scoresDb.addParticipantToWorkshop(
    reg.registrationId, reg.name, reg.email, reg.phone, reg.college, wsName
  );
  res.json({ success: true, participant: result });
}

// POST /api/portal/workshop/:workshopName/remove
function removeFromWorkshop(req, res) {
  const { secret, regId } = req.body;
  const role = checkAuth(secret, ['admin', 'coordinator', 'organizer']);
  if (!role) return res.status(401).json({ success: false, message: 'Unauthorized.' });
  const wsName = decodeURIComponent(req.params.workshopName);
  const ok = scoresDb.removeParticipantFromWorkshop(wsName, regId?.trim());
  if (!ok) return res.status(404).json({ success: false, message: 'Not found.' });
  res.json({ success: true });
}

// ═══════════════════════════════════════════════════════════════
// UPDATES / NOTIFICATIONS
// ═══════════════════════════════════════════════════════════════

// GET /api/portal/updates — public: all updates newest first
function getUpdates(req, res) {
  try {
    const updates = updatesDb.getAllUpdates();
    res.json({ success: true, updates });
  } catch(e) { res.status(500).json({ success: false, message: 'Server error.' }); }
}

// POST /api/portal/updates — post a new update (auth required)
function postUpdate(req, res) {
  const { secret, category, title, body, pinned, postedBy } = req.body;
  const role = checkAuth(secret, ['admin', 'coordinator', 'organizer']);
  if (!role) return res.status(401).json({ success: false, message: 'Unauthorized.' });
  if (!title?.trim() || !body?.trim()) {
    return res.status(400).json({ success: false, message: 'Title and body are required.' });
  }
  const update = updatesDb.addUpdate({ category, title, body, postedBy, postedByRole: role, pinned });
  res.json({ success: true, update });
}

// PUT /api/portal/updates/:id — edit an update
function editUpdate(req, res) {
  const { secret, title, body, category, pinned } = req.body;
  const role = checkAuth(secret, ['admin', 'coordinator', 'organizer']);
  if (!role) return res.status(401).json({ success: false, message: 'Unauthorized.' });
  const result = updatesDb.editUpdate(req.params.id, { title, body, category, pinned });
  if (!result) return res.status(404).json({ success: false, message: 'Update not found.' });
  res.json({ success: true, update: result });
}

// DELETE /api/portal/updates/:id
function deleteUpdate(req, res) {
  const { secret } = req.body;
  const role = checkAuth(secret, ['admin', 'coordinator', 'organizer']);
  if (!role) return res.status(401).json({ success: false, message: 'Unauthorized.' });
  const ok = updatesDb.deleteUpdate(req.params.id);
  if (!ok) return res.status(404).json({ success: false, message: 'Not found.' });
  res.json({ success: true });
}

// ═══════════════════════════════════════════════════════════════
// SPOT / MANUAL REGISTRATION (admin panel feature)
// ═══════════════════════════════════════════════════════════════

// POST /api/portal/spot-register — register a participant manually (spot reg)
async function spotRegister(req, res) {
  try {
    const { secret, ...fields } = req.body;
    if (secret !== process.env.ADMIN_SECRET) {
      return res.status(401).json({ success: false, message: 'Unauthorized.' });
    }
    const required = ['name','email','phone','college','passType'];
    for (const f of required) {
      if (!fields[f]?.trim()) {
        return res.status(400).json({ success: false, message: `${f} is required.` });
      }
    }
    // Check duplicate email
    const existing = db.findByEmail(fields.email.trim());
    if (existing && existing.paymentStatus === 'paid') {
      return res.status(409).json({ success: false, message: `Email already registered as ${existing.registrationId}.` });
    }
    const passConf = config.passes[fields.passType];
    if (!passConf) return res.status(400).json({ success: false, message: 'Invalid pass type.' });

    // Assign permanent ID immediately (spot reg = paid immediately)
    const permanentId = db.assignPermanentId();
    const { calculateFee } = require('../utils/feeCalculator');
    const { totalFee, breakdown } = calculateFee({
      passType:  fields.passType,
      workshops: fields.workshops || [],
    });

    const registration = {
      registrationId: permanentId,
      name:           fields.name.trim(),
      rollNumber:     (fields.rollNumber || '').trim(),
      email:          fields.email.trim().toLowerCase(),
      phone:          (fields.phone || '').replace(/[\s\-]/g,''),
      college:        fields.college.trim(),
      department:     (fields.department || '').trim(),
      yearOfStudy:    (fields.yearOfStudy || '').trim(),
      gender:         (fields.gender || '').trim(),
      heardVia:       'spot-registration',
      accommodation:  fields.accommodation || 'no',
      events:         fields.events   || [],
      workshops:      fields.workshops || [],
      passType:       fields.passType,
      totalFee,
      breakdown,
      paymentStatus:  'paid',
      transactionRef: fields.transactionRef || 'SPOT-CASH',
      registeredAt:   nowIST(),
      paidAt:         nowIST(),
      spotRegistered: true,
    };

    db.saveRegistration(registration);
    console.log(`📋 Spot registered: ${permanentId} — ${fields.name}`);

    // Auto-add to their events and workshops in scores db
    for (const ev of registration.events) {
      scoresDb.addParticipantToEvent(permanentId, registration.name, registration.email, registration.phone, registration.college, ev);
    }
    for (const ws of registration.workshops) {
      const wsName = config.workshops.find(w => w.id === ws)?.name || ws;
      scoresDb.addParticipantToWorkshop(permanentId, registration.name, registration.email, registration.phone, registration.college, wsName);
    }

    // Send confirmation email if email provided
    try {
      const qrDataURL = await generateParticipantQR(registration);
      const pt = participantEmail(registration, qrDataURL);
      await transporter.sendMail({
        from: `"E-Blaze 2K26 | EEESA" <${process.env.GMAIL_USER}>`,
        to:   registration.email,
        subject: pt.subject, html: pt.html, attachments: pt.attachments,
      });
    } catch(e) { console.error('Spot reg email failed:', e.message); }

    res.json({ success: true, registrationId: permanentId, totalFee, message: `Spot registered as ${permanentId}` });
  } catch(err) {
    console.error('spotRegister error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
}

// ═══════════════════════════════════════════════════════════════
// BULK / TARGETED EMAIL
// ═══════════════════════════════════════════════════════════════

// POST /api/portal/send-email — send email to all or selected participants
async function sendBulkEmail(req, res) {
  try {
    const { secret, subject, body, targetIds, targetAll } = req.body;
    if (secret !== process.env.ADMIN_SECRET) {
      return res.status(401).json({ success: false, message: 'Unauthorized.' });
    }
    if (!subject?.trim() || !body?.trim()) {
      return res.status(400).json({ success: false, message: 'Subject and body required.' });
    }
    const allRegs = db.getAllRegistrations();
    let recipients = allRegs;
    if (!targetAll && targetIds?.length) {
      recipients = allRegs.filter(r => targetIds.includes(r.registrationId));
    }
    if (recipients.length === 0) {
      return res.status(400).json({ success: false, message: 'No recipients found.' });
    }
    let sent = 0, failed = 0;
    for (const reg of recipients) {
      try {
        const html = `<div style="font-family:Arial,sans-serif;max-width:540px;border-top:4px solid #f5c518">
          <div style="background:#050505;padding:16px 22px;color:#f5c518;font-size:16px;font-weight:bold">⚡ E-Blaze 2K26</div>
          <div style="padding:20px 22px;font-size:14px;line-height:1.8;color:#333">
            <p>Dear <strong>${reg.name}</strong>,</p>
            ${body.replace(/\n/g,'<br>')}
            <p style="margin-top:20px;color:#888;font-size:12px">— E-Blaze 2K26 Team, EEESA · SVUCE</p>
          </div>
        </div>`;
        await transporter.sendMail({
          from:    `"E-Blaze 2K26 | EEESA" <${process.env.GMAIL_USER}>`,
          to:      reg.email,
          subject: subject.trim(),
          html,
        });
        sent++;
      } catch(e) { failed++; console.error(`Email failed for ${reg.email}:`, e.message); }
    }
    res.json({ success: true, sent, failed, total: recipients.length });
  } catch(err) {
    console.error('sendBulkEmail error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
}

// ═══════════════════════════════════════════════════════════════
// SYNC — called after payment confirm to auto-populate scores db
// ═══════════════════════════════════════════════════════════════
function syncParticipantToScores(reg) {
  try {
    for (const ev of (reg.events || [])) {
      scoresDb.addParticipantToEvent(reg.registrationId, reg.name, reg.email, reg.phone, reg.college, ev);
    }
    for (const wsId of (reg.workshops || [])) {
      const wsName = config.workshops.find(w => w.id === wsId)?.name || wsId;
      scoresDb.addParticipantToWorkshop(reg.registrationId, reg.name, reg.email, reg.phone, reg.college, wsName);
    }
  } catch(e) { console.error('syncParticipantToScores error:', e.message); }
}

module.exports = {
  portalLogin, participantLogin,
  getEventScores, getAllEventsSummary, updateEventScore, addToEvent, removeFromEvent,
  getWorkshopData, updateWorkshopProgress, addToWorkshop, removeFromWorkshop,
  getUpdates, postUpdate, editUpdate, deleteUpdate,
  spotRegister, sendBulkEmail, syncParticipantToScores,
};