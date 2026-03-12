// ═══════════════════════════════════════════════
// validate.js — Server-side input validation
// ═══════════════════════════════════════════════

const config = require('../config/config');

function validateRegistration(req, res, next) {
  const { name, rollNumber, email, phone, college, department, yearOfStudy, heardVia, workshops = [] } = req.body;
  const errors = [];

  if (!name?.trim())         errors.push('Full name is required');
  if (!rollNumber?.trim())   errors.push('Roll number is required');
  if (!college?.trim())      errors.push('College name is required');
  if (!department)           errors.push('Department is required');
  if (!yearOfStudy)          errors.push('Year of study is required');
  if (!heardVia)             errors.push('Please tell us how you heard about E-Blaze');

  // Email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRegex.test(email)) errors.push('Valid email address is required');

  // Phone validation (Indian 10-digit)
  const phoneClean = (phone || '').replace(/[\s\-]/g, '');
  if (!/^[6-9]\d{9}$/.test(phoneClean)) errors.push('Valid 10-digit Indian phone number is required');

  // Workshop count
  if (workshops.length > config.maxWorkshops) {
    errors.push(`Maximum ${config.maxWorkshops} workshops allowed`);
  }

  // Workshop IDs must be valid
  const validWsIds = config.workshops.map(w => w.id);
  const invalidWs  = workshops.filter(w => !validWsIds.includes(w));
  if (invalidWs.length) errors.push(`Invalid workshop selection: ${invalidWs.join(', ')}`);

  if (errors.length) {
    return res.status(400).json({ success: false, errors });
  }

  next();
}

function validatePaymentConfirm(req, res, next) {
  const { registrationId, transactionRef } = req.body;
  const errors = [];
  if (!registrationId?.trim()) errors.push('Registration ID is required');
  if (!transactionRef?.trim()) errors.push('Transaction reference / UTR is required');
  if (errors.length) return res.status(400).json({ success: false, errors });
  next();
}

module.exports = { validateRegistration, validatePaymentConfirm };