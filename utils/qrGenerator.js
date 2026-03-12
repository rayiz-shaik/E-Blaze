// ═══════════════════════════════════════════════════════════════
// qrGenerator.js
// Generates a QR code that encodes participant details.
// When scanned, shows: Name, ID, College, Events, Workshop, Fee
// Returns a base64 PNG data URL suitable for email embedding.
// ═══════════════════════════════════════════════════════════════

const QRCode = require('qrcode');

async function generateParticipantQR(registration) {
  const {
    registrationId,
    name,
    rollNumber,
    email,
    phone,
    college,
    department,
    yearOfStudy,
    events = [],
    workshops = [],
    accommodation,
    totalFee,
    paymentStatus,
  } = registration;

  // Build a structured text payload — readable when scanned
  const payload = [
    '⚡ E-BLAZE 2K26 — PARTICIPANT',
    '================================',
    `ID        : ${registrationId}`,
    `Name      : ${name}`,
    `Roll No   : ${rollNumber || 'N/A'}`,
    `Email     : ${email}`,
    `Phone     : ${phone}`,
    `College   : ${college}`,
    `Dept      : ${department || 'N/A'}`,
    `Year      : ${yearOfStudy || 'N/A'}`,
    `Events    : ${events.length ? events.join(', ') : 'General Entry'}`,
    `Workshops : ${workshops.length ? workshops.join(', ').toUpperCase() : 'None'}`,
    `Accom.    : ${accommodation === 'yes' ? 'Yes (+₹100)' : 'No'}`,
    `Fee Paid  : ₹${totalFee}`,
    `Status    : ${paymentStatus === 'paid' ? 'CONFIRMED ✓' : 'PENDING'}`,
    '================================',
    'EEESA · SVUCE, Tirupati',
  ].join('\n');

  // Generate QR as base64 PNG (for email embedding)
  const qrDataURL = await QRCode.toDataURL(payload, {
    errorCorrectionLevel: 'M',
    type: 'image/png',
    margin: 2,
    width: 280,
    color: {
      dark:  '#000000',
      light: '#ffffff',
    },
  });

  return qrDataURL; // data:image/png;base64,....
}

module.exports = { generateParticipantQR };