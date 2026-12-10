// Email via Nodemailer. If SMTP_* variables are not set (the default), emails are only
// logged to the console, so the app works with no email account at all.
const nodemailer = require('nodemailer');

const smtpConfigured = () => Boolean(process.env.SMTP_HOST);

let transporter;
const getTransporter = () => {
  if (!transporter) {
    transporter = smtpConfigured()
      ? nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT) || 587,
          secure: Number(process.env.SMTP_PORT) === 465,
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        })
      : nodemailer.createTransport({ jsonTransport: true });
  }
  return transporter;
};

// Never throws: a failed email must not break the request that triggered it.
const sendMail = async ({ to, subject, text }) => {
  if (process.env.NODE_ENV === 'test') return;
  try {
    await getTransporter().sendMail({
      from: process.env.MAIL_FROM || 'Donor Radar <no-reply@donorradar.local>',
      to,
      subject,
      text,
    });
    if (!smtpConfigured()) console.log(`[email:dev] to=${to} | ${subject}`);
  } catch (err) {
    console.error('[email] failed:', err.message);
  }
};

module.exports = { sendMail };
