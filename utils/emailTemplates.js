// ═══════════════════════════════════════════════════════════════
// emailTemplates.js
// 1. participantEmail — confirmation to participant (with pass name + QR)
// 2. adminEmail       — notification to organiser (with pass name + QR)
// 3. cancellationEmail — cancellation notice to participant
// ═══════════════════════════════════════════════════════════════
const config = require('../config/config');
// smartDate: works for both old UTC ISO strings and new IST strings
function smartDate(val) {
  if(!val) return '—';
  var s = String(val);
  if(s.indexOf('IST') !== -1) return s; // already formatted
  var d = new Date(s);
  if(isNaN(d.getTime())) return s;
  return d.toLocaleString('en-IN', {
    timeZone:'Asia/Kolkata',
    day:'2-digit', month:'2-digit', year:'numeric',
    hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:true
  }) + ' IST';
}


// ── 1. Participant Confirmation ───────────────────────────────
function participantEmail(reg, qrDataURL) {
  const passName  = config.passes[reg.passType]?.name || reg.passType || 'E-Blaze Pass';
  const passPrice = config.passes[reg.passType]?.price || reg.totalFee;
  const wsNames   = (reg.workshops || [])
    .map(id => config.workshops.find(w => w.id === id)?.name || id)
    .join(', ') || 'None';
  const evList = (reg.events || []).length
    ? reg.events.map((e,i) => `<li style="padding:2px 0">${i+1}. ${e}</li>`).join('')
    : '<li>General Entry</li>';
  const qrBase64 = qrDataURL.replace(/^data:image\/png;base64,/, '');

  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>
body{font-family:'Segoe UI',Arial,sans-serif;background:#0a0a0a;color:#e8dfc8;margin:0;padding:0;}
.wrap{max-width:560px;margin:20px auto;background:#0c0c0c;border:1px solid rgba(245,197,24,0.2);}
.hdr{background:#050505;padding:28px 28px 20px;text-align:center;border-bottom:2px solid #f5c518;}
.logo{font-family:Georgia,serif;font-size:26px;font-weight:900;color:#f5c518;letter-spacing:3px;}
.sub{font-size:11px;color:#8a7d60;letter-spacing:3px;margin-top:4px;}
.ok-bar{background:#1a3a1a;border-left:4px solid #22a355;padding:12px 22px;display:flex;align-items:center;gap:10px;}
.ok-bar span{font-size:14px;color:#6ddb8a;font-weight:600;}
.body{padding:24px 28px;}
.pass-badge{background:rgba(245,197,24,0.06);border:1px solid rgba(245,197,24,0.35);padding:14px 20px;text-align:center;margin:16px 0;}
.pass-badge .label{font-size:10px;color:#8a7d60;letter-spacing:3px;text-transform:uppercase;}
.pass-badge .name{font-family:Georgia,serif;font-size:22px;font-weight:900;color:#f5c518;letter-spacing:2px;margin-top:4px;}
.pass-badge .price{font-size:12px;color:#8a7d60;margin-top:3px;}
.id-badge{background:#111;border:1px solid rgba(245,197,24,0.25);padding:12px 18px;text-align:center;margin:14px 0;}
.id-badge .l{font-size:10px;color:#8a7d60;letter-spacing:3px;}
.id-badge .v{font-family:Georgia,serif;font-size:20px;font-weight:900;color:#f5c518;letter-spacing:3px;margin-top:3px;}
.section-title{font-size:10px;color:#f5c518;letter-spacing:3px;text-transform:uppercase;border-bottom:1px solid rgba(245,197,24,0.12);padding-bottom:5px;margin:16px 0 10px;}
.detail-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px;}
.di{background:#111;padding:9px 13px;}
.di .dl{font-size:10px;color:#8a7d60;letter-spacing:1px;}
.di .dv{font-size:13px;color:#e8dfc8;margin-top:2px;font-weight:600;}
.ev-list{background:#111;padding:9px 18px 11px;}
.ev-list ul{margin:5px 0 0;padding-left:16px;color:#e8dfc8;font-size:13px;line-height:1.7;}
.qr-box{text-align:center;padding:18px;background:#111;border:1px solid rgba(245,197,24,0.12);margin:16px 0;}
.qr-box img{width:175px;height:175px;}
.checklist{margin:14px 0;}
.ci{display:flex;gap:8px;padding:6px 0;border-bottom:1px solid rgba(245,197,24,0.05);font-size:13px;color:#8a7d60;}
.ci-ok{color:#22a355;font-weight:bold;flex-shrink:0;}
.tagline{text-align:center;padding:14px;background:#111;border:1px solid rgba(245,197,24,0.12);margin-top:16px;font-family:Georgia,serif;font-size:13px;color:#f5c518;letter-spacing:2px;}
.ft{background:#050505;padding:14px 28px;text-align:center;font-size:10px;color:#555;border-top:1px solid rgba(245,197,24,0.08);}
.ft a{color:#f5c518;text-decoration:none;}
</style></head><body>
<div class="wrap">
  <div class="hdr"><div class="logo">⚡ E-BLAZE 2K26</div><div class="sub">EEESA · SVUCE, TIRUPATI</div></div>
  <div class="ok-bar"><span style="font-size:18px">✅</span><span>Registration Confirmed! You're in.</span></div>
  <div class="body">
    <p style="font-size:13px;color:#8a7d60;line-height:1.8;margin:0 0 4px">Hello, <strong style="color:#fff">${reg.name}</strong> 👋</p>
    <p style="font-size:13px;color:#8a7d60;line-height:1.8;margin:0 0 14px">Your registration for <strong style="color:#f5c518">E-Blaze 2K26</strong> is confirmed. Welcome to the fest!</p>

    <div class="pass-badge">
      <div class="label">Your Pass</div>
      <div class="name">${passName}</div>
      <div class="price">₹${passPrice} · April 4 &amp; 5, 2026 · EEE Dept, SVUCE</div>
    </div>

    <div class="id-badge">
      <div class="l">Registration ID</div>
      <div class="v">${reg.registrationId}</div>
    </div>

    <div class="section-title">Personal Details</div>
    <div class="detail-grid">
      <div class="di"><div class="dl">Name</div><div class="dv">${reg.name}</div></div>
      <div class="di"><div class="dl">Roll Number</div><div class="dv">${reg.rollNumber||'—'}</div></div>
      <div class="di"><div class="dl">Email</div><div class="dv" style="font-size:11px">${reg.email}</div></div>
      <div class="di"><div class="dl">Phone</div><div class="dv">${reg.phone}</div></div>
      <div class="di"><div class="dl">College</div><div class="dv" style="font-size:11px">${reg.college}</div></div>
      <div class="di"><div class="dl">Year</div><div class="dv">${reg.yearOfStudy||'—'}</div></div>
      <div class="di"><div class="dl">Gender</div><div class="dv">${reg.gender||'—'}</div></div>
    </div>

    <div class="section-title">Events &amp; Workshops</div>
    <div class="ev-list"><div class="dl" style="font-size:10px;color:#8a7d60;letter-spacing:1px;">Event Preferences</div><ul>${evList}</ul></div>
    <div style="margin-top:7px;background:#111;padding:9px 18px;">
      <div class="dl" style="font-size:10px;color:#8a7d60;letter-spacing:1px;">Workshops</div>
      <div class="dv" style="font-size:13px;color:#e8dfc8;margin-top:3px;font-weight:600">${wsNames}</div>
    </div>
    <div style="margin-top:7px;background:#111;padding:9px 18px;">
      <div class="dl" style="font-size:10px;color:#8a7d60;letter-spacing:1px;">Accommodation</div>
      <div class="dv" style="font-size:13px;color:#e8dfc8;margin-top:3px;font-weight:600">${reg.accommodation==='yes'?'Yes — requested':'Not required'}</div>
    </div>

    <div style="background:#111;border-left:3px solid #f5c518;padding:11px 16px;margin:14px 0;display:flex;justify-content:space-between;align-items:center;">
      <div><div class="dl" style="font-size:10px;color:#8a7d60;letter-spacing:1px;">Total Fee Paid</div><div style="font-size:11px;color:#555;margin-top:2px">UTR: ${reg.transactionRef||'—'}</div></div>
      <div style="font-family:Georgia,serif;font-size:22px;font-weight:900;color:#f5c518">₹${reg.totalFee}</div>
    </div>

    <div class="qr-box">
      <div style="font-size:11px;color:#f5c518;letter-spacing:2px;text-transform:uppercase;margin-bottom:10px;">📱 Your Entry QR Code</div>
      <img src="cid:participantQR" alt="Entry QR"/>
      <div style="font-size:11px;color:#8a7d60;margin-top:8px">Show at the registration desk for instant check-in.<br/>Your pass type (${passName}) is encoded inside.</div>
    </div>

    <div class="section-title">Day-of Checklist</div>
    <div class="checklist">
      <div class="ci"><span class="ci-ok">✔</span>Report to registration desk by 8:30 AM on April 4, 2026</div>
      <div class="ci"><span class="ci-ok">✔</span>Carry your college ID card on both days</div>
      <div class="ci"><span class="ci-ok">✔</span>Show this email QR code at the entry desk</div>
      <div class="ci"><span class="ci-ok">✔</span>Venue: EEE Department, SVUCE, Tirupati</div>
      <div class="ci"><span class="ci-ok">✔</span>Follow <a href="${config.event.instagram}" style="color:#f5c518">@e_blaze_2k26_</a> for updates</div>
    </div>

    <div class="tagline">⚡ Igniting Minds. Powering Innovations. ⚡</div>
  </div>
  <div class="ft">© 2026 E-Blaze | EEESA · SVUCE, Tirupati &nbsp;·&nbsp; <a href="mailto:${config.event.email}">${config.event.email}</a></div>
</div>
</body></html>`;

  return {
    subject:     `✅ Confirmed — E-Blaze 2K26 | ${passName} | ${reg.registrationId}`,
    html,
    attachments: [{ filename:'participant-qr.png', content:qrBase64, encoding:'base64', cid:'participantQR' }],
  };
}

// ── 2. Admin Notification ─────────────────────────────────────
function adminEmail(reg, qrDataURL) {
  const passName = config.passes[reg.passType]?.name || reg.passType || '—';
  const qrBase64 = qrDataURL.replace(/^data:image\/png;base64,/, '');
  const wsNames  = (reg.workshops||[]).join(', ').toUpperCase() || 'None';

  const html = `<!DOCTYPE html><html><head><style>
body{font-family:Arial,sans-serif;background:#f4f4f4;margin:0;padding:14px;}
.wrap{max-width:520px;margin:0 auto;background:#fff;border-top:4px solid #f5c518;}
.hdr{background:#050505;padding:16px 22px;color:#f5c518;font-size:16px;font-weight:bold;}
.body{padding:18px 22px;}
table{width:100%;border-collapse:collapse;font-size:13px;}
td{padding:7px 10px;border-bottom:1px solid #eee;}
td:first-child{color:#555;width:36%;font-weight:600;}
.pass-cell{color:#f5c518;font-weight:900;font-size:14px;}
.qr-cell{text-align:center;padding:14px;}
.qr-cell img{width:155px;height:155px;border:1px solid #ddd;}
.ft{background:#f9f9f9;padding:10px 22px;font-size:11px;color:#999;border-top:1px solid #eee;}
</style></head><body>
<div class="wrap">
  <div class="hdr">⚡ E-Blaze 2K26 — New Registration</div>
  <div class="body">
    <p style="font-size:13px;color:#555;margin:0 0 14px"><strong style="color:#111">New participant confirmed &amp; paid.</strong></p>
    <table>
      <tr><td>Reg ID</td><td style="font-family:monospace;color:#f5c518;font-weight:bold">${reg.registrationId}</td></tr>
      <tr><td>Pass</td><td class="pass-cell">${passName}</td></tr>
      <tr><td>Name</td><td>${reg.name}</td></tr>
      <tr><td>Roll Number</td><td>${reg.rollNumber||'—'}</td></tr>
      <tr><td>Email</td><td>${reg.email}</td></tr>
      <tr><td>Phone</td><td>${reg.phone}</td></tr>
      <tr><td>College</td><td>${reg.college}</td></tr>
      <tr><td>Department</td><td>${reg.department||'—'}</td></tr>
      <tr><td>Year</td><td>${reg.yearOfStudy||'—'}</td></tr>
      <tr><td>Gender</td><td>${reg.gender||'—'}</td></tr>
      <tr><td>Accommodation</td><td>${reg.accommodation==='yes'?'✅ Yes — requested':'No'}</td></tr>
      <tr><td>Events</td><td>${(reg.events||[]).join(', ')||'General'}</td></tr>
      <tr><td>Workshops</td><td>${wsNames}</td></tr>
      <tr><td>Total Fee</td><td><strong>₹${reg.totalFee}</strong></td></tr>
      <tr><td>Transaction</td><td>${reg.transactionRef||'—'}</td></tr>
      <tr><td>Registered At</td><td>${smartDate(reg.registeredAt)}</td></tr>
      <tr><td>Paid At</td><td>${smartDate(reg.paidAt)}</td></tr>
      <tr><td>Heard Via</td><td>${reg.heardVia||'—'}</td></tr>
    </table>
    <div class="qr-cell"><div style="font-size:11px;color:#888;margin-bottom:8px">PARTICIPANT QR</div><img src="cid:adminQR" alt="QR"/></div>
  </div>
  <div class="ft">E-Blaze 2K26 Admin · eblaze.eee.svuce@gmail.com</div>
</div></body></html>`;

  return {
    subject:     `[E-Blaze 2K26] ${passName} — ${reg.name} | ${reg.registrationId}`,
    html,
    attachments: [{ filename:'participant-qr.png', content:qrBase64, encoding:'base64', cid:'adminQR' }],
  };
}

// ── 3. Cancellation Email ─────────────────────────────────────
function cancellationEmail(reg, reason) {
  const passName = config.passes[reg.passType]?.name || reg.passType || 'E-Blaze Pass';

  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"/><style>
body{font-family:'Segoe UI',Arial,sans-serif;background:#0a0a0a;color:#e8dfc8;margin:0;padding:0;}
.wrap{max-width:540px;margin:20px auto;background:#0c0c0c;border:1px solid rgba(229,62,62,0.35);}
.hdr{background:#0a0a0a;padding:26px 28px 18px;text-align:center;border-bottom:3px solid #e53e3e;}
.hdr-t{font-family:Georgia,serif;font-size:20px;font-weight:900;color:#e53e3e;letter-spacing:2px;}
.hdr-s{font-size:11px;color:#8a7d60;letter-spacing:2px;margin-top:5px;}
.body{padding:22px 28px;}
.alert{background:rgba(229,62,62,0.07);border:1px solid rgba(229,62,62,0.3);padding:16px 20px;margin-bottom:16px;text-align:center;}
.dr{display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid rgba(229,62,62,0.07);font-size:13px;}
.dk{color:#8a7d60;} .dv{color:#fff;font-weight:600;}
.reason{background:#111;border-left:3px solid #e53e3e;padding:11px 15px;margin:14px 0;font-size:13px;color:#8a7d60;line-height:1.7;}
.ft{background:#050505;padding:14px 28px;text-align:center;font-size:11px;color:#555;border-top:1px solid rgba(229,62,62,0.1);}
.ft a{color:#f5c518;text-decoration:none;}
</style></head><body>
<div class="wrap">
  <div class="hdr"><div class="hdr-t">🚫 Registration Cancelled</div><div class="hdr-s">E-BLAZE 2K26 · EEESA · SVUCE, TIRUPATI</div></div>
  <div class="body">
    <div class="alert">
      <div style="font-size:30px;margin-bottom:8px">⛔</div>
      <div style="font-size:14px;color:#e8dfc8;line-height:1.8">Your registration for <strong style="color:#f5c518">E-Blaze 2K26</strong> has been <strong style="color:#e53e3e">cancelled</strong>.<br/>You are no longer permitted to attend.</div>
    </div>
    <div class="dr"><span class="dk">Registration ID</span><span class="dv" style="font-family:monospace;color:#e53e3e">${reg.registrationId}</span></div>
    <div class="dr"><span class="dk">Name</span><span class="dv">${reg.name}</span></div>
    <div class="dr"><span class="dk">Pass</span><span class="dv">${passName}</span></div>
    <div class="dr"><span class="dk">Cancelled At</span><span class="dv">${new Date().toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true})} IST</span></div>
    <div style="font-size:10px;color:#8a7d60;letter-spacing:2px;margin:14px 0 5px;text-transform:uppercase;">Reason</div>
    <div class="reason">${reason||'Invalid or fraudulent payment transaction reference provided.'}</div>
    <p style="font-size:13px;color:#8a7d60;line-height:1.8;margin-top:14px">
      This decision is final. <strong style="color:#e53e3e">No refund will be issued</strong> per our non-refundable payment policy and zero tolerance for fraudulent activity.<br/><br/>
      If you believe this is an error, email us at <a href="mailto:eblaze.eee.svuce@gmail.com" style="color:#f5c518">eblaze.eee.svuce@gmail.com</a> with valid payment proof.
    </p>
  </div>
  <div class="ft">© 2026 E-Blaze | EEESA · SVUCE &nbsp;·&nbsp; <a href="mailto:eblaze.eee.svuce@gmail.com">eblaze.eee.svuce@gmail.com</a></div>
</div></body></html>`;

  return {
    subject: `❌ Registration Cancelled — E-Blaze 2K26 | ${reg.registrationId}`,
    html,
  };
}

module.exports = { participantEmail, adminEmail, cancellationEmail };