// mailer.js — Gmail SMTP transporter
require('dotenv').config();
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,  // App Password — not regular Gmail password
  },
});

// Test connection on startup
transporter.verify((err) => {
  if (err) console.error('⚠️  Mailer not connected:', err.message);
  else     console.log('✅  Mailer ready — Gmail SMTP connected');
});

module.exports = transporter;