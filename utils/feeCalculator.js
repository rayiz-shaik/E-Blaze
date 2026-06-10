// ═══════════════════════════════════════════════════════════════
// feeCalculator.js
// Pass-based pricing: Spark ₹399 / Pulse ₹499 / Surge ₹599
// Fee is determined by passType sent from frontend.
// If passType is missing (legacy), falls back to totalFee field.
// ═══════════════════════════════════════════════════════════════
const config = require('../config/config');

function calculateFee({ passType, totalFee, workshops = [] }) {
  // Pass-based pricing
  const pass = config.passes[passType];
  if (pass) {
    const wsNames = workshops
      .map(id => config.workshops.find(w => w.id === id)?.name || id)
      .join(', ');
    const breakdown = [
      `${pass.name} pass`,
      wsNames ? `Workshops: ${wsNames}` : null,
    ].filter(Boolean).join(' | ');

    return {
      totalFee:       pass.price,
      breakdown,
      breakdownArray: [breakdown],
    };
  }

  // Fallback: use whatever fee the frontend sent
  const fee = Number(totalFee) || 399;
  return {
    totalFee:       fee,
    breakdown:      `Registration fee: ₹${fee}`,
    breakdownArray: [`Registration fee: ₹${fee}`],
  };
}

module.exports = { calculateFee };