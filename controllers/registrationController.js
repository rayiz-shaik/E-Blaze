// ═══════════════════════════════════════════════════════════════
// registrationController.js — E-Blaze 2K26
// All routes: register, pay info, confirm, cancel, contact, admin
// ═══════════════════════════════════════════════════════════════
require('dotenv').config();
const db           = require('../utils/db');
const { calculateFee }          = require('../utils/feeCalculator');
const { generateParticipantQR } = require('../utils/qrGenerator');
const { participantEmail, adminEmail, cancellationEmail } = require('../utils/emailTemplates');
const transporter  = require('../utils/mailer');
const { syncParticipantToScores } = require('./portalController');
const config       = require('../config/config');
// ── IST timestamp helper ─────────────────────────────────────
// India Standard Time = UTC + 5:30
// Stored as readable string: "04/04/2026, 09:15:30 AM IST"
function nowIST() {
  return new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day:    '2-digit', month: '2-digit', year: 'numeric',
    hour:   '2-digit', minute: '2-digit', second: '2-digit',
    hour12: true,
  }) + ' IST';
}
function toIST(isoString) {
  if (!isoString) return '—';
  return new Date(isoString).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day:    '2-digit', month: '2-digit', year: 'numeric',
    hour:   '2-digit', minute: '2-digit', second: '2-digit',
    hour12: true,
  }) + ' IST';
}


// ── 1. Submit Registration ────────────────────────────────────
async function submitRegistration(req, res) {
  try {
    const {
      name, rollNumber, email, phone, college,
      department, yearOfStudy, gender, heardVia,
      accommodation = 'no',
      events     = [],
      workshops  = [],
      passType,
      totalFee,
    } = req.body;

    // Duplicate check — same email already paid
    const existing = db.findByEmail(email);
    if (existing && existing.paymentStatus === 'paid') {
      return res.status(409).json({
        success: false,
        message: `This email is already registered with ID ${existing.registrationId}.`,
      });
    }

    // Temp ID — permanent ID assigned only after payment confirmed
    const tempId = db.generateTempId();

    const { totalFee: fee, breakdown } = calculateFee({ passType, totalFee, workshops });

    const registration = {
      registrationId: tempId,
      name:          name.trim(),
      rollNumber:    (rollNumber||'').trim(),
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
      passType:      passType || 'spark',
      totalFee:      fee,
      breakdown,
      paymentStatus: 'pending',
      transactionRef: null,
      registeredAt:  nowIST(),
      paidAt:        null,
    };

    db.saveRegistration(registration);
    console.log(`📝 Pending: ${tempId} — ${name} (${passType}, ₹${fee})`);

    res.status(201).json({ success: true, registrationId: tempId, totalFee: fee });

  } catch (err) {
    console.error('submitRegistration error:', err);
    res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
}

// ── 2. Get Payment Info ───────────────────────────────────────
function getPaymentInfo(req, res) {
  try {
    const reg = db.findById(req.params.registrationId);
    if (!reg) return res.status(404).json({ success: false, message: 'Registration not found.' });
    if (reg.paymentStatus === 'paid') {
      return res.status(409).json({ success: false, message: 'Already paid.', registrationId: reg.registrationId });
    }
    res.json({
      success: true,
      registrationId: reg.registrationId,
      name:      reg.name,
      passType:  reg.passType,
      totalFee:  reg.totalFee,
      upiId:     process.env.UPI_ID   || 'your_upi_id@bank',
      upiName:   process.env.UPI_NAME || 'EEESA E-Blaze 2K26',
    });
  } catch (err) {
    console.error('getPaymentInfo error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
}

// ── 3. Confirm Payment ────────────────────────────────────────
async function confirmPayment(req, res) {
  try {
    const { registrationId, transactionRef } = req.body;

    const reg = db.findById(registrationId);
    if (!reg)  return res.status(404).json({ success: false, message: 'Registration not found.' });
    if (reg.paymentStatus === 'paid') {
      return res.status(409).json({ success: false, message: 'Already confirmed.', registrationId: reg.registrationId });
    }

    // markPaid assigns permanent EB26-XXXX ID at this moment
    const updated = db.markPaid(registrationId, transactionRef.trim());
    if (!updated) return res.status(500).json({ success: false, message: 'Could not confirm payment.' });

    console.log(`💰 Confirmed: ${updated.registrationId} | UTR: ${transactionRef}`);

    // Auto-populate scores DB with this participant's events & workshops
    syncParticipantToScores(updated);

    // Generate QR
    const qrDataURL = await generateParticipantQR(updated);

    // Email to participant
    try {
      const pt = participantEmail(updated, qrDataURL);
      await transporter.sendMail({ from:`"E-Blaze 2K26 | EEESA" <${process.env.GMAIL_USER}>`, to:updated.email, subject:pt.subject, html:pt.html, attachments:pt.attachments });
      console.log(`📧 Confirmation → ${updated.email}`);
    } catch(e) { console.error('Participant email failed:', e.message); }

    // Email to admin
    try {
      const at = adminEmail(updated, qrDataURL);
      await transporter.sendMail({ from:`"E-Blaze Registrations" <${process.env.GMAIL_USER}>`, to:process.env.ADMIN_EMAIL, subject:at.subject, html:at.html, attachments:at.attachments });
      console.log('📧 Admin notified');
    } catch(e) { console.error('Admin email failed:', e.message); }

    res.json({ success:true, registrationId:updated.registrationId, name:updated.name, email:updated.email, totalFee:updated.totalFee });

  } catch (err) {
    console.error('confirmPayment error:', err);
    res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
}

// ── 4. Admin Cancel Registration ──────────────────────────────
// DELETE /api/admin/cancel  body: { registrationId, reason, secret }
async function adminCancel(req, res) {
  try {
    const { registrationId, reason, secret } = req.body;
    if (secret !== process.env.ADMIN_SECRET) {
      return res.status(401).json({ success: false, message: 'Unauthorized.' });
    }
    if (!registrationId?.trim()) {
      return res.status(400).json({ success: false, message: 'registrationId required.' });
    }

    const reg = db.cancelRegistration(registrationId.trim());
    if (!reg) return res.status(404).json({ success: false, message: 'Registration not found.' });

    console.log(`🚫 Cancelled: ${registrationId} — ${reg.name}`);

    // Send cancellation email to participant
    try {
      const ct = cancellationEmail(reg, reason || 'Invalid payment transaction reference.');
      await transporter.sendMail({
        from:    `"E-Blaze 2K26 | EEESA" <${process.env.GMAIL_USER}>`,
        to:      reg.email,
        subject: ct.subject,
        html:    ct.html,
      });
      console.log(`📧 Cancellation email → ${reg.email}`);
    } catch(e) { console.error('Cancellation email failed:', e.message); }

    res.json({ success:true, message:`Registration ${registrationId} cancelled. Email sent to ${reg.email}.` });

  } catch(err) {
    console.error('adminCancel error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
}

// ── 5. Contact Form ───────────────────────────────────────────
async function contactForm(req, res) {
  try {
    const { name, email, subject, message } = req.body;
    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      return res.status(400).json({ success: false, message: 'Name, email and message required.' });
    }
    const emailRx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRx.test(email)) return res.status(400).json({ success: false, message: 'Invalid email.' });

    const html = `<div style="font-family:Arial,sans-serif;max-width:520px;border-top:4px solid #f5c518">
      <div style="background:#050505;padding:16px 24px;color:#f5c518;font-size:15px;font-weight:bold">⚡ E-Blaze 2K26 — Contact Form</div>
      <div style="padding:20px 24px"><table style="width:100%;border-collapse:collapse;font-size:13px">
        <tr><td style="padding:7px 0;color:#555;width:26%;font-weight:600">From</td><td>${name}</td></tr>
        <tr><td style="padding:7px 0;color:#555;font-weight:600">Email</td><td><a href="mailto:${email}">${email}</a></td></tr>
        <tr><td style="padding:7px 0;color:#555;font-weight:600">Subject</td><td>${subject||'General Enquiry'}</td></tr>
        <tr><td style="padding:7px 0;color:#555;font-weight:600;vertical-align:top">Message</td><td style="white-space:pre-wrap;line-height:1.6">${message}</td></tr>
        <tr><td style="padding:7px 0;color:#555;font-weight:600">Sent</td><td>${new Date().toLocaleString('en-IN')}</td></tr>
      </table></div>
    </div>`;

    await transporter.sendMail({ from:`"E-Blaze Contact" <${process.env.GMAIL_USER}>`, to:process.env.ADMIN_EMAIL, replyTo:email, subject:`[Contact] ${subject||'Enquiry'} — ${name}`, html });
    console.log(`📧 Contact from ${name}`);
    res.json({ success: true });
  } catch(err) {
    console.error('contactForm error:', err);
    res.status(500).json({ success: false, message: 'Failed to send message.' });
  }
}

// ── 6. Admin: View All ────────────────────────────────────────
function adminGetAll(req, res) {
  try {
    if (req.query.secret !== process.env.ADMIN_SECRET) return res.status(401).json({ success:false, message:'Unauthorized.' });
    res.json({ success:true, summary:db.getSummary(), registrations:db.getAllRegistrations() });
  } catch(err) { res.status(500).json({ success:false, message:'Server error.' }); }
}

// ── 7. Admin: Export CSV ──────────────────────────────────────
function adminExportCSV(req, res) {
  try {
    if (req.query.secret !== process.env.ADMIN_SECRET) return res.status(401).json({ success:false, message:'Unauthorized.' });
    const regs = db.getAllRegistrations();
    const headers = ['Registration ID','Name','Roll Number','Email','Phone','College','Department','Year','Gender','Pass Type','Accommodation','Events','Workshops','Total Fee','Payment Status','Transaction Ref','Registered At','Paid At','Heard Via'];
    const rows = regs.map(r => [
      r.registrationId, r.name, r.rollNumber||'', r.email, r.phone, r.college,
      r.department||'', r.yearOfStudy||'', r.gender||'',
      config.passes[r.passType]?.name || r.passType || '',
      r.accommodation,
      (r.events||[]).join(' | '),
      (r.workshops||[]).join(' | '),
      r.totalFee, r.paymentStatus, r.transactionRef||'',
      r.registeredAt || '',
      r.paidAt       || '',
      r.heardVia||'',
    ].map(v=>`"${String(v).replace(/"/g,'""')}"`).join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    res.setHeader('Content-Type','text/csv');
    res.setHeader('Content-Disposition','attachment; filename="eblaze2k26.csv"');
    res.send(csv);
  } catch(err) { res.status(500).json({ success:false, message:'Server error.' }); }
}

// ── Admin: Edit Participant Details + Resend Email ────────────
// POST /api/admin/edit
// Updates correctable fields (name, email, phone, etc.) in the DB,
// regenerates the QR code with corrected data, and resends the
// confirmation email to the (possibly corrected) email address.
async function adminEditParticipant(req, res) {
  try {
    const { registrationId, secret, ...fields } = req.body;

    if (secret !== process.env.ADMIN_SECRET) {
      return res.status(401).json({ success: false, message: 'Unauthorized.' });
    }
    if (!registrationId?.trim()) {
      return res.status(400).json({ success: false, message: 'registrationId is required.' });
    }

    // Check record exists and is paid
    const existing = db.findById(registrationId.trim());
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Registration not found.' });
    }
    if (existing.paymentStatus !== 'paid') {
      return res.status(400).json({ success: false, message: 'Can only edit confirmed (paid) registrations.' });
    }

    // Apply edits — only allowed fields, nothing structural
    const updated = db.updateRegistration(registrationId.trim(), fields);
    if (!updated) {
      return res.status(500).json({ success: false, message: 'Could not save changes.' });
    }

    console.log(`✏️  Edited: ${registrationId} — changed by admin`);

    // Regenerate QR with corrected details
    const qrDataURL = await generateParticipantQR(updated);

    // Resend confirmation email to the (possibly corrected) email address
    try {
      const pt = participantEmail(updated, qrDataURL);
      await transporter.sendMail({
        from:    `"E-Blaze 2K26 | EEESA" <${process.env.GMAIL_USER}>`,
        to:      updated.email,
        subject: `[Updated] ${pt.subject}`,
        html:    pt.html,
        attachments: pt.attachments,
      });
      console.log(`📧 Updated confirmation → ${updated.email}`);
    } catch (e) {
      console.error('Resend email failed:', e.message);
      // Still return success — data was saved even if email failed
      return res.json({
        success: true,
        warning: 'Details saved but confirmation email failed to send. Check Gmail settings.',
        registrationId: updated.registrationId,
        name:  updated.name,
        email: updated.email,
      });
    }

    res.json({
      success: true,
      message: `Details updated and confirmation email resent to ${updated.email}`,
      registrationId: updated.registrationId,
      name:  updated.name,
      email: updated.email,
    });

  } catch (err) {
    console.error('adminEditParticipant error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
}

module.exports = { submitRegistration, getPaymentInfo, confirmPayment, adminCancel, adminEditParticipant, contactForm, adminGetAll, adminExportCSV };