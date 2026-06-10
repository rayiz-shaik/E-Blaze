// ═══════════════════════════════════════════════════════════════
// config.js — ALL SETTINGS IN ONE PLACE
// ═══════════════════════════════════════════════════════════════
module.exports = {

  event: {
    name:       'E-Blaze 2K26',
    organizer:  'EEESA — Electrical & Electronics Engineering Students Association',
    college:    'Sri Venkateswara University College of Engineering',
    location:   'EEE Department, SVUCE, Tirupati, Andhra Pradesh',
    dates:      'April 4 & 5, 2026',
    dateDay1:   'Saturday, April 4, 2026',
    dateDay2:   'Sunday, April 5, 2026',
    reportTime: '8:30 AM on April 4, 2026',
    instagram:  'https://www.instagram.com/e_blaze_2k26_',
    email:      'eblaze.eee.svuce@gmail.com',
  },

  idPrefix: 'EB26',

  // ── Pass pricing ─────────────────────────────────────────────
  // TO CHANGE PRICE: edit values here ONLY
  passes: {
    spark: { name: 'The Spark', price: 349, originalPrice: 400, maxEvents: 4, maxWorkshops: 0 },
    pulse: { name: 'The Pulse', price: 399, originalPrice: 500, maxEvents: 3, maxWorkshops: 1, allowedWorkshops: ['pcb','rps'] },
    surge: { name: 'The Surge', price: 499, originalPrice: 650, maxEvents: 5, maxWorkshops: 2, allowedWorkshops: ['pcb','rps','iot'] },
  },

  // Legacy fee structure (kept for backward compat with feeCalculator)
  fees: {
    base: 99,
    accommodation: 0,
    workshop1Price: 0,
    workshop2Price: 0,
    workshops: { pcb: 0, rps: 0, iot: 0 },
  },

  // ── Events list ───────────────────────────────────────────────
  // TO ADD EVENT: add to correct array + add chip in pass-details.html
  events: {
    technical: [
      'Tech Hunt', 'Circuit Mania', 'Project Expo', 'Code Craft Fusion',
    ],
    nonTechnical: [
      'Ideathon', 'Paper Presentation', 'Know Your Branch',
      'E-Sports', 'Show Your Talent',
    ],
    fun: ['Fun Events'],
  },

  // ── Workshops ─────────────────────────────────────────────────
  workshops: [
    { id: 'pcb',      name: 'PCB Design'     },
    { id: 'rps', name: 'RPS Design' },
    { id: 'iot',      name: 'IoT Bootcamp'   },
  ],

  maxWorkshops: 2,
};