// ═══════════════════════════════════════════════════════════════
// registrationController.js
// Three main flows:
//   1. submitRegistration — save data → return ID + fee
//   2. getPaymentInfo     — serve payment page data (UPI/QR)
//   3. confirmPayment     — mark paid + send QR emails
// ═══════════════════════════════════════════════════════════════

require('dotenv').config();
const db              = require('../utils/db');
const { calculateFee }          = require('../utils/feeCalculator');
const { generateParticipantQR } = require('../utils/qrGenerator');
const { participantEmail, adminEmail } = require('../utils/emailTemplates');
const transporter     = require('../utils/mailer');

// ── 1. Submit Registration ────────────────────────────────────
// POST /api/register
// Saves participant data and returns registrationId + fee
async function submitRegistration(req, res) {
  try {
    const {
      name, rollNumber, email, phone, college, department,
      yearOfStudy, gender, heardVia,
      accommodation = 'no',
      events = [],
      workshops = [],
    } = req.body;

    // Check for duplicate email
    const existing = db.findByEmail(email);
    if (existing && existing.paymentStatus === 'paid') {
      return res.status(409).json({
        success: false,
        message: `This email is already registered with ID ${existing.registrationId}.`,
      });
    }

    // Generate sequential ID: EB26-0001, EB26-0002 ...
    const registrationId = db.generateId();

    // Calculate fee server-side
    const { totalFee, breakdown, breakdownArray } = calculateFee({ accommodation, workshops });

    // Build registration record
    const registration = {
      registrationId,
      name:          name.trim(),
      rollNumber:    rollNumber.trim(),
      email:         email.trim().toLowerCase(),
      phone:         phone.replace(/[\s\-]/g, ''),
      college:       college.trim(),
      department:    department || '',
      yearOfStudy:   yearOfStudy || '',
      gender:        gender || '',
      heardVia:      heardVia || '',
      accommodation,
      events,
      workshops,
      totalFee,
      breakdown,
      breakdownArray,
      paymentStatus: 'pending',
      transactionRef: null,
      registeredAt:  new Date().toISOString(),
      paidAt:        null,
    };

    db.saveRegistration(registration);

    console.log(`✅ New registration: ${registrationId} — ${name} (₹${totalFee})`);

    res.status(201).json({
      success:        true,
      registrationId,
      totalFee,
      breakdown,
    });

  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
}

// ── 2. Get Payment Info ───────────────────────────────────────
// GET /api/pay/:registrationId
// Returns data for the payment page (UPI ID, amount)
function getPaymentInfo(req, res) {
  const { registrationId } = req.params;
  const reg = db.findById(registrationId);

  if (!reg) {
    return res.status(404).json({ success: false, message: 'Registration not found.' });
  }
  if (reg.paymentStatus === 'paid') {
    return res.status(409).json({ success: false, message: 'Payment already completed.', registrationId });
  }

  res.json({
    success:        true,
    registrationId: reg.registrationId,
    name:           reg.name,
    totalFee:       reg.totalFee,
    breakdown:      reg.breakdown,
    upiId:          process.env.UPI_ID   || 'your_upi_id@bank',
    upiName:        process.env.UPI_NAME || 'EEESA E-Blaze 2K26',
  });
}

// ── 3. Confirm Payment ────────────────────────────────────────
// POST /api/confirm-payment
// Marks paid, generates QR, sends both emails
async function confirmPayment(req, res) {
  try {
    const { registrationId, transactionRef } = req.body;

    const reg = db.findById(registrationId);
    if (!reg) {
      return res.status(404).json({ success: false, message: 'Registration not found.' });
    }
    if (reg.paymentStatus === 'paid') {
      return res.status(409).json({ success: false, message: 'Payment already confirmed.', registrationId });
    }

    // Mark as paid in DB
    const updated = db.markPaid(registrationId, transactionRef.trim());
    console.log(`💰 Payment confirmed: ${registrationId} — ₹${updated.totalFee} | Ref: ${transactionRef}`);

    // Generate QR code with participant details
    const qrDataURL = await generateParticipantQR(updated);

    // Send participant confirmation email
    const pTemplate = participantEmail(updated, qrDataURL);
    try {
      await transporter.sendMail({
        from:        `"E-Blaze 2K26 | EEESA" <${process.env.GMAIL_USER}>`,
        to:          updated.email,
        subject:     pTemplate.subject,
        html:        pTemplate.html,
        attachments: pTemplate.attachments,
      });
      console.log(`📧 Confirmation email sent to ${updated.email}`);
    } catch (emailErr) {
      console.error('⚠️  Participant email failed:', emailErr.message);
      // Don't fail the whole request — still confirm payment
    }

    // Send admin notification email
    const aTemplate = adminEmail(updated, qrDataURL);
    try {
      await transporter.sendMail({
        from:        `"E-Blaze Registration System" <${process.env.GMAIL_USER}>`,
        to:          process.env.ADMIN_EMAIL,
        subject:     aTemplate.subject,
        html:        aTemplate.html,
        attachments: aTemplate.attachments,
      });
      console.log(`📧 Admin notification sent`);
    } catch (emailErr) {
      console.error('⚠️  Admin email failed:', emailErr.message);
    }

    res.json({
      success:        true,
      registrationId: updated.registrationId,
      name:           updated.name,
      email:          updated.email,
      totalFee:       updated.totalFee,
      message:        'Payment confirmed! Confirmation email sent.',
    });

  } catch (err) {
    console.error('Confirm payment error:', err);
    res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
}

// ── 4. Admin — View All Registrations ─────────────────────────
// GET /api/admin/registrations?secret=xxx
function adminGetAll(req, res) {
  const { secret } = req.query;
  if (secret !== process.env.ADMIN_SECRET) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }

  const registrations = db.getAllRegistrations();
  const summary       = db.getSummary();

  res.json({ success: true, summary, registrations });
}

// ── 5. Admin — Download CSV ────────────────────────────────────
// GET /api/admin/export?secret=xxx
function adminExportCSV(req, res) {
  const { secret } = req.query;
  if (secret !== process.env.ADMIN_SECRET) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }

  const registrations = db.getAllRegistrations();

  const headers = [
    'Registration ID', 'Name', 'Roll Number', 'Email', 'Phone',
    'College', 'Department', 'Year', 'Gender', 'Accommodation',
    'Events', 'Workshops', 'Total Fee', 'Breakdown',
    'Payment Status', 'Transaction Ref', 'Registered At', 'Paid At', 'Heard Via',
  ];

  const rows = registrations.map(r => [
    r.registrationId,
    r.name,
    r.rollNumber || '',
    r.email,
    r.phone,
    r.college,
    r.department || '',
    r.yearOfStudy || '',
    r.gender || '',
    r.accommodation,
    (r.events || []).join(' | '),
    (r.workshops || []).join(' | '),
    r.totalFee,
    r.breakdown || '',
    r.paymentStatus,
    r.transactionRef || '',
    r.registeredAt ? new Date(r.registeredAt).toLocaleString('en-IN') : '',
    r.paidAt       ? new Date(r.paidAt).toLocaleString('en-IN') : '',
    r.heardVia || '',
  ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','));

  const csv = [headers.join(','), ...rows].join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="eblaze2k26-registrations.csv"');
  res.send(csv);
}

module.exports = {
  submitRegistration,
  getPaymentInfo,
  confirmPayment,
  adminGetAll,
  adminExportCSV,
};