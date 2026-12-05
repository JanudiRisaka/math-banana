import 'dotenv/config';
import nodemailer from 'nodemailer';

const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
const port = Number(process.env.SMTP_PORT?.trim() || (host === 'smtp.gmail.com' ? 465 : 587));

const transporter = nodemailer.createTransport({
  host,
  port,
  secure: port === 465,
  requireTLS: port !== 465,
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 15000,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendEmail(mail) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS || !process.env.SENDER_EMAIL) {
    throw Object.assign(new Error('Set SMTP_USER, SMTP_PASS, and SENDER_EMAIL'), {
      code: 'SMTP_CONFIG_MISSING',
    });
  }

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw Object.assign(new Error('SMTP_PORT must be between 1 and 65535'), {
      code: 'SMTP_PORT_INVALID',
    });
  }

  return transporter.sendMail({ ...mail, from: process.env.SENDER_EMAIL });
}

export default transporter;
