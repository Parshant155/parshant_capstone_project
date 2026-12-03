import nodemailer from 'nodemailer';

let transporter;
const getTransporter = () => {
  if (transporter !== undefined) return transporter;
  transporter = process.env.SMTP_HOST
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      })
    : null;
  return transporter;
};

const template = (title, message) => `
  <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden">
    <div style="background:#0F766E;color:#fff;padding:16px 24px;font-size:20px;font-weight:bold">MediMate</div>
    <div style="padding:24px;color:#0F172A">
      <h2 style="margin-top:0">${title}</h2>
      <p style="line-height:1.6">${message}</p>
    </div>
    <div style="background:#F8FAFC;padding:12px 24px;font-size:12px;color:#64748b">This is an automated message from MediMate.</div>
  </div>`;

// Email failures must never break an API request
export async function sendEmail(to, subject, message) {
  try {
    const t = getTransporter();
    if (!t) return console.log(`[email skipped – SMTP not configured] to=${to} subject="${subject}"`);
    await t.sendMail({ from: process.env.EMAIL_FROM, to, subject, html: template(subject, message) });
  } catch (err) {
    console.error('Email error:', err.message);
  }
}
