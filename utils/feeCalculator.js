// ═══════════════════════════════════════════════
// feeCalculator.js — Server-side fee calculation
// ═══════════════════════════════════════════════

const config = require('../config/config');

function calculateFee({ accommodation, workshops = [] }) {
  const fees    = config.fees;
  let total     = fees.base;
  const breakdown = [`Events access: ₹${fees.base}`];

  // Accommodation
  if (accommodation === 'yes') {
    total += fees.accommodation;
    breakdown.push(`Food & Accommodation: ₹${fees.accommodation}`);
  }

  // Workshops (up to maxWorkshops)
  const validWorkshops = workshops
    .filter(w => fees.workshops[w] !== undefined)
    .slice(0, config.maxWorkshops);

  for (const ws of validWorkshops) {
    const wsFee = fees.workshops[ws];
    total += wsFee;
    const wsName = config.workshops.find(w => w.id === ws)?.name || ws;
    breakdown.push(`Workshop — ${wsName}: ₹${wsFee}`);
  }

  return {
    totalFee: total,
    breakdown: breakdown.join(' | '),
    breakdownArray: breakdown,
  };
}

module.exports = { calculateFee };