// ═══════════════════════════════════════════════════════════════
// validate.js — Server-side input validation
// ═══════════════════════════════════════════════════════════════
const config = require('../config/config');

function validateRegistration(req, res, next) {
  const {
    name, rollNumber, email, phone, college,
    department, yearOfStudy, heardVia,
    workshops = [],
    passType,
    totalFee,
  } = req.body;

  const errors = [];

  if (!name?.trim())       errors.push('Full name is required');
  if (!rollNumber?.trim()) errors.push('Roll number is required');
  if (!college?.trim())    errors.push('College name is required');
  if (!department)         errors.push('Department is required');
  if (!yearOfStudy)        errors.push('Year of study is required');
  if (!heardVia)           errors.push('Please tell us how you heard about E-Blaze');

  const emailRx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRx.test(email)) errors.push('Valid email address is required');

  const phone10 = (phone || '').replace(/[\s\-]/g, '');
  if (!/^[6-9]\d{9}$/.test(phone10)) errors.push('Valid 10-digit Indian phone number is required');

  // Workshop validation — only required for Pulse and Surge passes
  const pass = config.passes[passType] || null;
  if (pass && pass.maxWorkshops > 0) {
    if (workshops.length === 0) {
      errors.push(`Please select at least 1 workshop for the ${pass.name} pass`);
    }
    if (workshops.length > pass.maxWorkshops) {
      errors.push(`Maximum ${pass.maxWorkshops} workshop(s) allowed for the ${pass.name} pass`);
    }
    // Check allowed workshops for this pass (e.g. Pulse can only choose PCB or RPS)
    if (pass.allowedWorkshops && pass.allowedWorkshops.length > 0) {
      const notAllowed = workshops.filter(w => !pass.allowedWorkshops.includes(w));
      if (notAllowed.length) {
        errors.push(`Workshop(s) not available for the ${pass.name} pass: ${notAllowed.join(', ')}`);
      }
    }
  }

  // Validate workshop IDs are known values
  const validIds = config.workshops.map(w => w.id);
  const invalid  = workshops.filter(w => !validIds.includes(w));
  if (invalid.length) errors.push(`Unknown workshop: ${invalid.join(', ')}`);

  if (errors.length) return res.status(400).json({ success: false, errors });
  next();
}

function validatePaymentConfirm(req, res, next) {
  const { registrationId, transactionRef } = req.body;
  const errors = [];
  if (!registrationId?.trim()) errors.push('Registration ID is required');
  if (!transactionRef?.trim()) errors.push('UTR / Transaction reference is required');
  if (errors.length) return res.status(400).json({ success: false, errors });
  next();
}

module.exports = { validateRegistration, validatePaymentConfirm };