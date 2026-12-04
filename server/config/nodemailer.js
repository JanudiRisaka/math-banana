import 'dotenv/config';
import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: 'smtp-relay.brevo.com',
  port: 587,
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

  return transporter.sendMail({ ...mail, from: process.env.SENDER_EMAIL });
}

export default transporter;
