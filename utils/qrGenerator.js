// qrGenerator.js — generates per-participant QR entry pass
// QR content includes pass name so it's visible when scanned at entry desk
const QRCode = require('qrcode');
const config = require('../config/config');

async function generateParticipantQR(reg) {
  const passName = config.passes[reg.passType]?.name || reg.passType || 'Standard Pass';

  const payload = [
    '⚡ E-BLAZE 2K26 — PARTICIPANT',
    '================================',
    `ID        : ${reg.registrationId}`,
    `Name      : ${reg.name}`,
    `Pass      : ${passName}`,
    `Roll No   : ${reg.rollNumber || 'N/A'}`,
    `Email     : ${reg.email}`,
    `Phone     : ${reg.phone}`,
    `College   : ${reg.college}`,
    `Dept      : ${reg.department || 'N/A'}`,
    `Year      : ${reg.yearOfStudy || 'N/A'}`,
    `Events    : ${(reg.events||[]).length ? reg.events.join(', ') : 'General Entry'}`,
    `Workshops : ${(reg.workshops||[]).length ? reg.workshops.join(', ').toUpperCase() : 'None'}`,
    `Accom.    : ${reg.accommodation === 'yes' ? 'Yes — requested' : 'No'}`,
    `Fee Paid  : ₹${reg.totalFee}`,
    `Status    : CONFIRMED ✓`,
    '================================',
    'EEESA · SVUCE, Tirupati',
  ].join('\n');

  return QRCode.toDataURL(payload, {
    errorCorrectionLevel: 'M',
    type:   'image/png',
    margin: 2,
    width:  280,
    color:  { dark: '#000000', light: '#ffffff' },
  });
}

module.exports = { generateParticipantQR };