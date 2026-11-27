// Nodemailer setup. Real email is only attempted when EMAIL_ENABLED is exactly 'true'.
// Callers must catch errors: a failed email must never fail a request.
const nodemailer = require('nodemailer');

let transporter = null;

function isEmailEnabled() {
  return process.env.EMAIL_ENABLED === 'true';
}

function getTransporter() {
  if (!transporter) {
    const port = Number(process.env.EMAIL_PORT || 465);
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port,
      secure: port === 465, // only port 465 uses TLS from the start
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });
  }
  return transporter;
}

// Send one email. 'bcc' is an array of student addresses; 'to' is our own
// sender address so the batch is not exposed in the "to" field.
async function sendMail({ to, bcc, subject, text }) {
  const from = process.env.EMAIL_FROM || process.env.EMAIL_USER;
  return getTransporter().sendMail({ from, to, bcc, subject, text });
}

module.exports = { isEmailEnabled, sendMail };
