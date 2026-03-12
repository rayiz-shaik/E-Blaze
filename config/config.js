// ═══════════════════════════════════════════════════════════════
// config.js — ALL SETTINGS IN ONE PLACE
// ═══════════════════════════════════════════════════════════════
// TO CHANGE FEES:       Edit the `fees` section below
// TO CHANGE EVENT INFO: Edit the `event` section below
// TO CHANGE UPI:        Edit your .env file (UPI_ID, UPI_NAME)
// ═══════════════════════════════════════════════════════════════

module.exports = {

  // ── Event Details ────────────────────────────────────────────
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

  // ── Registration ID Format ────────────────────────────────────
  // IDs will be: EB26-0001, EB26-0002, EB26-0003 ...
  // The counter auto-increments from registrations.json
  idPrefix: 'EB26',

  // ── Fees ─────────────────────────────────────────────────────
  // TO CHANGE ANY FEE — edit the values here ONLY
  // The fee calculator in feeCalculator.js reads from this config
  fees: {
    base:          99,   // Access to all technical + non-technical + fun events
    accommodation: 100,  // Food & accommodation for both days
    workshops: {
      pcb:       150,    // PCB Design Workshop
      inverter:  150,    // Inverter Design Workshop
      iot:       150,    // IoT Bootcamp
      // TO ADD A NEW WORKSHOP FEE:
      // newworkshop: 150,
    },
  },

  // ── Available Events ─────────────────────────────────────────
  // TO ADD A NEW EVENT: add it to the correct array below
  // Must also add the checkbox in register.html → pages/register.html
  events: {
    technical: [
      'Tech Hunt',
      'Circuit Mania',
      'Fly Wheels',
      'Code Craft Fusion',
      // Add more technical events here
    ],
    nonTechnical: [
      'Ideathon',
      'Poster Presentation',
      'Know Your Branch',
      'Show Your Talent',
      // Add more non-technical events here
    ],
    fun: [
      'Fun Events',
      // Surprise events can be added here
    ],
  },

  // ── Workshop Options ─────────────────────────────────────────
  // TO ADD A NEW WORKSHOP: add here AND in register.html AND fees.workshops above
  workshops: [
    { id: 'pcb',      name: 'PCB Design',      fee: 150 },
    { id: 'inverter', name: 'Inverter Design',  fee: 150 },
    { id: 'iot',      name: 'IoT Bootcamp',     fee: 150 },
  ],

  // Max workshops a participant can register for
  maxWorkshops: 2,

};