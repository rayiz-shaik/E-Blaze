// ═══════════════════════════════════════════════════════════════
// scoresDb.js — Event Scores & Workshop Progress Database
// File: scores.json
// Structure:
//   {
//     events: {
//       "Tech Hunt": {
//         participants: {
//           "EB26-0001": { regId, name, email, phone, college, round, score,
//                          rank, status, notes, updatedAt, updatedBy }
//         },
//         rounds: ["Round 1", "Round 2", "Final"],
//         evaluationFields: ["Time Taken", "Components Found", "Accuracy"]
//       }
//     },
//     workshops: {
//       "PCB Design": {
//         participants: {
//           "EB26-0001": { regId, name, email, phone, college,
//                          attendance, progress, score, notes, updatedAt, updatedBy }
//         },
//         progressFields: ["Circuit Completed", "Soldering Quality", "Testing Done"]
//       }
//     }
//   }
// ═══════════════════════════════════════════════════════════════

const fs   = require('fs');
const path = require('path');

const SCORES_PATH = path.join(__dirname, '..', 'scores.json');

// ── Event definitions: rounds and evaluation fields ──────────
const EVENT_CONFIG = {
  'Tech Hunt': {
    rounds: ['Round 1', 'Final'],
    evaluationFields: ['Components Found', 'Time Taken (mins)', 'Accuracy Score'],
    teamEvent: false,
  },
  'Circuit Mania': {
    rounds: ['Round 1', 'Final'],
    evaluationFields: ['Circuit Identified', 'Fault Detected', 'Time Taken (mins)'],
    teamEvent: false,
  },
  'Project Expo': {
    rounds: ['Presentation'],
    evaluationFields: ['Innovation (10)', 'Feasibility (10)', 'Presentation (10)', 'Q&A (10)'],
    teamEvent: false,
  },
  'Code Craft Fusion': {
    rounds: ['Round 1', 'Round 2', 'Final'],
    evaluationFields: ['Code Quality (10)', 'Functionality (10)', 'Innovation (10)'],
    teamEvent: true,
    teamSize: '1-3',
  },
  'Ideathon': {
    rounds: ['Preliminary', 'Final Pitch'],
    evaluationFields: ['Innovation (10)', 'Feasibility (10)', 'Impact (10)', 'Presentation (10)'],
    teamEvent: true,
    teamSize: '2-4',
  },
  'Paper Presentation': {
    rounds: ['Presentation'],
    evaluationFields: ['Content (10)', 'Research Depth (10)', 'Presentation (10)', 'Q&A (10)'],
    teamEvent: false,
  },
  'Know Your Branch': {
    rounds: ['Round 1', 'Final'],
    evaluationFields: ['Technical Knowledge (10)', 'Communication (10)', 'Confidence (10)'],
    teamEvent: false,
  },
  'E-Sports': {
    rounds: ['Qualifier', 'Semi Final', 'Final'],
    evaluationFields: ['Win/Loss', 'Score', 'Rank'],
    teamEvent: false,
  },
  'Show Your Talent': {
    rounds: ['Performance'],
    evaluationFields: ['Performance (10)', 'Creativity (10)', 'Crowd Response (10)'],
    teamEvent: false,
  },
  'Fun Events': {
    rounds: ['Round 1'],
    evaluationFields: ['Score', 'Notes'],
    teamEvent: false,
  },
};

const WORKSHOP_CONFIG = {
  'PCB Design': {
    progressFields: ['Circuit Design', 'Component Placement', 'Soldering Quality', 'Testing & Verification'],
  },
  'RPS Design': {
    progressFields: ['Transformer Winding', 'Rectifier Circuit', 'Regulation Circuit', 'Output Testing'],
  },
  'IoT Bootcamp': {
    progressFields: ['Hardware Setup', 'Sensor Integration', 'Code Implementation', 'Final Demo'],
  },
};

// ── Read / Write ──────────────────────────────────────────────
function readScores() {
  if (!fs.existsSync(SCORES_PATH)) {
    const empty = { events: {}, workshops: {} };
    fs.writeFileSync(SCORES_PATH, JSON.stringify(empty, null, 2));
    return empty;
  }
  try   { return JSON.parse(fs.readFileSync(SCORES_PATH, 'utf-8')); }
  catch { return { events: {}, workshops: {} }; }
}

function writeScores(data) {
  fs.writeFileSync(SCORES_PATH, JSON.stringify(data, null, 2));
}

// ── IST timestamp ─────────────────────────────────────────────
function nowIST() {
  return new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day:'2-digit', month:'2-digit', year:'numeric',
    hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:true,
  }) + ' IST';
}

// ── Get config for an event ───────────────────────────────────
function getEventConfig(eventName) {
  return EVENT_CONFIG[eventName] || {
    rounds: ['Round 1'],
    evaluationFields: ['Score', 'Notes'],
    teamEvent: false,
  };
}

function getWorkshopConfig(workshopName) {
  return WORKSHOP_CONFIG[workshopName] || {
    progressFields: ['Progress', 'Notes'],
  };
}

// ── Ensure event/workshop slot exists ─────────────────────────
function ensureEvent(db, eventName) {
  if (!db.events[eventName]) {
    const cfg = getEventConfig(eventName);
    db.events[eventName] = {
      participants: {},
      rounds:           cfg.rounds,
      evaluationFields: cfg.evaluationFields,
      teamEvent:        cfg.teamEvent || false,
    };
  }
}

function ensureWorkshop(db, workshopName) {
  if (!db.workshops[workshopName]) {
    const cfg = getWorkshopConfig(workshopName);
    db.workshops[workshopName] = {
      participants:   {},
      progressFields: cfg.progressFields,
    };
  }
}

// ── Add participant to an event (called on registration confirm) ─
function addParticipantToEvent(regId, name, email, phone, college, eventName) {
  const db = readScores();
  ensureEvent(db, eventName);
  if (!db.events[eventName].participants[regId]) {
    db.events[eventName].participants[regId] = {
      regId, name, email, phone, college,
      round:     db.events[eventName].rounds[0] || 'Round 1',
      scores:    {},   // { fieldName: value }
      totalScore: null,
      rank:      null,
      status:    'Active',  // Active | Eliminated | Promoted | Winner
      notes:     '',
      addedAt:   nowIST(),
      updatedAt: null,
      updatedBy: null,
    };
    writeScores(db);
  }
  return db.events[eventName].participants[regId];
}

// ── Add participant to a workshop ─────────────────────────────
function addParticipantToWorkshop(regId, name, email, phone, college, workshopName) {
  const db = readScores();
  ensureWorkshop(db, workshopName);
  if (!db.workshops[workshopName].participants[regId]) {
    const cfg = getWorkshopConfig(workshopName);
    const progress = {};
    cfg.progressFields.forEach(f => { progress[f] = 'Pending'; });
    db.workshops[workshopName].participants[regId] = {
      regId, name, email, phone, college,
      attendance: 'Present',
      progress,
      score:     null,
      notes:     '',
      addedAt:   nowIST(),
      updatedAt: null,
      updatedBy: null,
    };
    writeScores(db);
  }
  return db.workshops[workshopName].participants[regId];
}

// ── Update event participant scores/status ───────────────────
function updateEventParticipant(eventName, regId, updates, updatedBy) {
  const db = readScores();
  ensureEvent(db, eventName);
  const p = db.events[eventName].participants[regId];
  if (!p) return null;
  const allowed = ['round','scores','totalScore','rank','status','notes'];
  allowed.forEach(k => { if (updates[k] !== undefined) p[k] = updates[k]; });
  p.updatedAt = nowIST();
  p.updatedBy = updatedBy || 'coordinator';
  writeScores(db);
  return p;
}

// ── Update workshop participant progress ──────────────────────
function updateWorkshopParticipant(workshopName, regId, updates, updatedBy) {
  const db = readScores();
  ensureWorkshop(db, workshopName);
  const p = db.workshops[workshopName].participants[regId];
  if (!p) return null;
  const allowed = ['attendance','progress','score','notes'];
  allowed.forEach(k => { if (updates[k] !== undefined) p[k] = updates[k]; });
  p.updatedAt = nowIST();
  p.updatedBy = updatedBy || 'organizer';
  writeScores(db);
  return p;
}

// ── Remove participant from event/workshop ────────────────────
function removeParticipantFromEvent(eventName, regId) {
  const db = readScores();
  if (!db.events[eventName]) return false;
  delete db.events[eventName].participants[regId];
  writeScores(db);
  return true;
}

function removeParticipantFromWorkshop(workshopName, regId) {
  const db = readScores();
  if (!db.workshops[workshopName]) return false;
  delete db.workshops[workshopName].participants[regId];
  writeScores(db);
  return true;
}

// ── Get all participants for an event ─────────────────────────
function getEventData(eventName) {
  const db = readScores();
  if (!db.events[eventName]) {
    const cfg = getEventConfig(eventName);
    return { participants: {}, rounds: cfg.rounds, evaluationFields: cfg.evaluationFields };
  }
  return db.events[eventName];
}

function getWorkshopData(workshopName) {
  const db = readScores();
  if (!db.workshops[workshopName]) {
    const cfg = getWorkshopConfig(workshopName);
    return { participants: {}, progressFields: cfg.progressFields };
  }
  return db.workshops[workshopName];
}

// ── Get participant's results across all their events ─────────
function getParticipantResults(regId) {
  const db = readScores();
  const results = { events: {}, workshops: {} };
  Object.entries(db.events).forEach(([name, data]) => {
    if (data.participants[regId]) {
      results.events[name] = {
        ...data.participants[regId],
        rounds:           data.rounds,
        evaluationFields: data.evaluationFields,
      };
    }
  });
  Object.entries(db.workshops).forEach(([name, data]) => {
    if (data.participants[regId]) {
      results.workshops[name] = {
        ...data.participants[regId],
        progressFields: data.progressFields,
      };
    }
  });
  return results;
}

// ── Get all scores data (for main admin) ─────────────────────
function getAllScores() {
  return readScores();
}

module.exports = {
  EVENT_CONFIG, WORKSHOP_CONFIG,
  getEventConfig, getWorkshopConfig,
  addParticipantToEvent, addParticipantToWorkshop,
  updateEventParticipant, updateWorkshopParticipant,
  removeParticipantFromEvent, removeParticipantFromWorkshop,
  getEventData, getWorkshopData,
  getParticipantResults, getAllScores,
  ensureEvent, ensureWorkshop,
};