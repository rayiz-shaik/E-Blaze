// ═══════════════════════════════════════════════════════════════
// emailTemplates.js
// TWO templates:
//   1. participantEmail() — sent to participant on payment confirm
//   2. adminEmail()       — sent to admin for every new registration
// Both embed the participant QR code as an inline image.
// ═══════════════════════════════════════════════════════════════

const config = require('../config/config');

// ── 1. Participant Confirmation Email ─────────────────────────
function participantEmail(reg, qrDataURL) {
  const wsNames = (reg.workshops || [])
    .map(w => {
      const found = config.workshops.find(x => x.id === w);
      return found ? found.name : w;
    }).join(', ') || 'None';

  const eventsList = (reg.events || []).length
    ? reg.events.map(e => `<li style="padding:3px 0">${e}</li>`).join('')
    : '<li>General Entry (all events)</li>';

  // Convert data URL to base64 for CID embedding
  const qrBase64 = qrDataURL.replace(/^data:image\/png;base64,/, '');

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <style>
    body{font-family:'Segoe UI',Arial,sans-serif;background:#0a0a0a;color:#e8dfc8;margin:0;padding:0;}
    .wrap{max-width:580px;margin:20px auto;background:#0c0c0c;border:1px solid rgba(245,197,24,0.2);}
    .hdr{background:linear-gradient(135deg,#0a0a0a,#111);padding:32px 30px 24px;text-align:center;border-bottom:2px solid #f5c518;}
    .hdr-logo{font-family:Georgia,serif;font-size:28px;font-weight:900;color:#f5c518;letter-spacing:3px;}
    .hdr-sub{font-size:12px;color:#8a7d60;letter-spacing:3px;margin-top:4px;}
    .success-bar{background:#1a3a1a;border-left:4px solid #22a355;padding:14px 24px;display:flex;align-items:center;gap:12px;}
    .success-bar span{font-size:15px;color:#6ddb8a;font-weight:600;}
    .body{padding:28px 30px;}
    .greeting{font-size:17px;color:#fff;margin-bottom:16px;}
    .greeting strong{color:#f5c518;}
    .id-badge{background:#111;border:1px solid rgba(245,197,24,0.3);padding:14px 20px;text-align:center;margin:20px 0;}
    .id-badge .label{font-size:10px;color:#8a7d60;letter-spacing:3px;text-transform:uppercase;}
    .id-badge .id{font-family:Georgia,serif;font-size:22px;font-weight:900;color:#f5c518;letter-spacing:3px;margin-top:4px;}
    .section{margin:20px 0;}
    .section-title{font-size:10px;color:#f5c518;letter-spacing:3px;text-transform:uppercase;border-bottom:1px solid rgba(245,197,24,0.15);padding-bottom:6px;margin-bottom:12px;}
    .detail-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;}
    .detail-item{background:#111;padding:10px 14px;}
    .detail-label{font-size:10px;color:#8a7d60;letter-spacing:1px;text-transform:uppercase;}
    .detail-val{font-size:13px;color:#e8dfc8;margin-top:3px;font-weight:600;}
    .fee-box{background:#111;border-left:3px solid #f5c518;padding:14px 18px;display:flex;justify-content:space-between;align-items:center;margin:16px 0;}
    .fee-box .label{font-size:11px;color:#8a7d60;letter-spacing:1px;}
    .fee-box .amount{font-family:Georgia,serif;font-size:22px;font-weight:900;color:#f5c518;}
    .events-list{background:#111;padding:10px 18px 12px;}
    .events-list ul{margin:6px 0 0;padding-left:18px;color:#e8dfc8;font-size:13px;line-height:1.7;}
    .qr-section{text-align:center;padding:20px;background:#111;border:1px solid rgba(245,197,24,0.15);margin:20px 0;}
    .qr-section img{width:180px;height:180px;}
    .qr-title{font-size:11px;color:#f5c518;letter-spacing:2px;text-transform:uppercase;margin-bottom:10px;}
    .qr-note{font-size:11px;color:#8a7d60;margin-top:8px;}
    .checklist{margin:16px 0;}
    .check-item{display:flex;gap:8px;padding:7px 0;border-bottom:1px solid rgba(245,197,24,0.06);font-size:13px;color:#8a7d60;}
    .check-icon{color:#22a355;font-weight:bold;flex-shrink:0;}
    .footer-note{background:#070707;padding:20px 30px;text-align:center;font-size:11px;color:#555;border-top:1px solid rgba(245,197,24,0.08);}
    .footer-note a{color:#f5c518;text-decoration:none;}
  </style>
</head>
<body>
<div class="wrap">
  <div class="hdr">
    <div class="hdr-logo">⚡ E-BLAZE 2K26</div>
    <div class="hdr-sub">EEESA · SVUCE, TIRUPATI</div>
  </div>

  <div class="success-bar">
    <span style="font-size:18px">✅</span>
    <span>Registration Confirmed! You're officially in.</span>
  </div>

  <div class="body">
    <div class="greeting">Hello, <strong>${reg.name}</strong> 👋</div>
    <p style="font-size:13px;color:#8a7d60;line-height:1.8;margin-bottom:0">
      Your registration for <strong style="color:#f5c518">E-Blaze 2K26</strong> has been confirmed successfully. 
      We're thrilled to have you join us for the grandest edition yet!
    </p>

    <div class="id-badge">
      <div class="label">Your Registration ID</div>
      <div class="id">${reg.registrationId}</div>
    </div>

    <div class="section">
      <div class="section-title">Personal Details</div>
      <div class="detail-grid">
        <div class="detail-item"><div class="detail-label">Name</div><div class="detail-val">${reg.name}</div></div>
        <div class="detail-item"><div class="detail-label">Roll Number</div><div class="detail-val">${reg.rollNumber || '—'}</div></div>
        <div class="detail-item"><div class="detail-label">Email</div><div class="detail-val" style="font-size:11px">${reg.email}</div></div>
        <div class="detail-item"><div class="detail-label">Phone</div><div class="detail-val">${reg.phone}</div></div>
        <div class="detail-item"><div class="detail-label">College</div><div class="detail-val" style="font-size:11px">${reg.college}</div></div>
        <div class="detail-item"><div class="detail-label">Year</div><div class="detail-val">${reg.yearOfStudy || '—'}</div></div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Events &amp; Workshops</div>
      <div class="events-list">
        <div class="detail-label" style="font-size:10px;margin-bottom:2px">Events Registered</div>
        <ul>${eventsList}</ul>
      </div>
      <div style="margin-top:8px;background:#111;padding:10px 18px;">
        <div class="detail-label">Workshops</div>
        <div class="detail-val" style="margin-top:4px;font-size:13px">${wsNames}</div>
      </div>
      <div style="margin-top:8px;background:#111;padding:10px 18px;">
        <div class="detail-label">Accommodation</div>
        <div class="detail-val" style="margin-top:4px;font-size:13px">${reg.accommodation === 'yes' ? 'Yes — Food & Accommodation included' : 'Not required'}</div>
      </div>
    </div>

    <div class="fee-box">
      <div>
        <div class="label">Total Fee Paid</div>
        <div style="font-size:11px;color:#555;margin-top:2px">Transaction: ${reg.transactionRef || '—'}</div>
      </div>
      <div class="amount">₹${reg.totalFee}</div>
    </div>

    <!-- QR Code — Your Entry Pass -->
    <div class="qr-section">
      <div class="qr-title">📱 Your Personal Entry QR Code</div>
      <img src="cid:participantQR" alt="Participant QR Code"/>
      <div class="qr-note">Show or scan this QR at the registration desk on April 4th.<br/>It contains all your details for fast check-in.</div>
    </div>

    <div class="section">
      <div class="section-title">Day-of Checklist</div>
      <div class="checklist">
        <div class="check-item"><span class="check-icon">✔</span>Report to registration desk by 8:30 AM on April 4, 2026</div>
        <div class="check-item"><span class="check-icon">✔</span>Carry your college ID card on both days</div>
        <div class="check-item"><span class="check-icon">✔</span>Show this email QR code at the registration desk</div>
        <div class="check-item"><span class="check-icon">✔</span>Venue: EEE Department, SVUCE, Tirupati</div>
        <div class="check-item"><span class="check-icon">✔</span>Follow <a href="${config.event.instagram}" style="color:#f5c518">@e_blaze_2k26_</a> on Instagram for schedule updates</div>
      </div>
    </div>

    <div style="text-align:center;margin-top:24px;padding:16px;background:#111;border:1px solid rgba(245,197,24,0.15);">
      <div style="font-family:Georgia,serif;font-size:13px;color:#f5c518;letter-spacing:2px">
        ⚡ Igniting Minds. Powering Innovations. ⚡
      </div>
      <div style="font-size:11px;color:#555;margin-top:6px">April 4 &amp; 5, 2026 · EEE Dept, SVUCE, Tirupati</div>
    </div>
  </div>

  <div class="footer-note">
    © 2026 E-Blaze | EEESA · SVUCE, Tirupati &nbsp;·&nbsp;
    <a href="mailto:${config.event.email}">${config.event.email}</a> &nbsp;·&nbsp;
    <a href="${config.event.instagram}">Instagram</a>
  </div>
</div>
</body>
</html>`;

  return {
    subject: `✅ Registration Confirmed — E-Blaze 2K26 | ${reg.registrationId}`,
    html,
    // Attach QR as inline CID image
    attachments: [{
      filename:    'participant-qr.png',
      content:     qrBase64,
      encoding:    'base64',
      cid:         'participantQR',
    }],
  };
}

// ── 2. Admin Notification Email ───────────────────────────────
function adminEmail(reg, qrDataURL) {
  const qrBase64 = qrDataURL.replace(/^data:image\/png;base64,/, '');
  const wsNames  = (reg.workshops || []).join(', ').toUpperCase() || 'None';

  const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body{font-family:Arial,sans-serif;background:#f4f4f4;margin:0;padding:16px;}
    .wrap{max-width:520px;margin:0 auto;background:#fff;border-top:4px solid #f5c518;}
    .hdr{background:#050505;padding:18px 24px;color:#f5c518;font-size:17px;font-weight:bold;}
    .body{padding:20px 24px;}
    table{width:100%;border-collapse:collapse;font-size:13px;}
    td{padding:8px 12px;border-bottom:1px solid #eee;}
    td:first-child{color:#555;width:38%;font-weight:600;}
    td:last-child{color:#111;}
    .badge{display:inline-block;background:#f5c518;color:#000;font-weight:bold;padding:3px 10px;font-size:13px;letter-spacing:1px;}
    .qr-cell{text-align:center;padding:16px;}
    .qr-cell img{width:160px;height:160px;border:1px solid #ddd;}
    .footer{background:#f9f9f9;padding:12px 24px;font-size:11px;color:#999;border-top:1px solid #eee;}
  </style>
</head>
<body>
<div class="wrap">
  <div class="hdr">⚡ E-Blaze 2K26 — New Registration</div>
  <div class="body">
    <p style="font-size:13px;color:#555;margin:0 0 16px">
      <strong style="color:#111">New participant registered &amp; payment confirmed.</strong>
    </p>
    <div class="badge">${reg.registrationId}</div>
    <table style="margin-top:16px">
      <tr><td>Name</td><td>${reg.name}</td></tr>
      <tr><td>Roll Number</td><td>${reg.rollNumber || '—'}</td></tr>
      <tr><td>Email</td><td>${reg.email}</td></tr>
      <tr><td>Phone</td><td>${reg.phone}</td></tr>
      <tr><td>College</td><td>${reg.college}</td></tr>
      <tr><td>Department</td><td>${reg.department || '—'}</td></tr>
      <tr><td>Year</td><td>${reg.yearOfStudy || '—'}</td></tr>
      <tr><td>Gender</td><td>${reg.gender || '—'}</td></tr>
      <tr><td>Accommodation</td><td>${reg.accommodation === 'yes' ? '✅ Yes' : 'No'}</td></tr>
      <tr><td>Events</td><td>${(reg.events || []).join(', ') || 'General'}</td></tr>
      <tr><td>Workshops</td><td>${wsNames}</td></tr>
      <tr><td>Total Fee</td><td><strong>₹${reg.totalFee}</strong></td></tr>
      <tr><td>Fee Breakdown</td><td style="font-size:11px">${reg.breakdown || '—'}</td></tr>
      <tr><td>Transaction Ref</td><td>${reg.transactionRef || '—'}</td></tr>
      <tr><td>Registered At</td><td>${new Date(reg.registeredAt).toLocaleString('en-IN')}</td></tr>
      <tr><td>Payment At</td><td>${reg.paidAt ? new Date(reg.paidAt).toLocaleString('en-IN') : '—'}</td></tr>
      <tr><td>Heard Via</td><td>${reg.heardVia || '—'}</td></tr>
    </table>
    <div class="qr-cell">
      <div style="font-size:11px;color:#888;margin-bottom:8px;">PARTICIPANT QR CODE</div>
      <img src="cid:adminQR" alt="QR Code"/>
    </div>
  </div>
  <div class="footer">E-Blaze 2K26 Admin System · eblaze.eee.svuce@gmail.com</div>
</div>
</body>
</html>`;

  return {
    subject: `[E-Blaze 2K26] New Registration — ${reg.name} | ${reg.registrationId}`,
    html,
    attachments: [{
      filename: 'participant-qr.png',
      content:  qrBase64,
      encoding: 'base64',
      cid:      'adminQR',
    }],
  };
}

module.exports = { participantEmail, adminEmail };