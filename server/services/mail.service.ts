import nodemailer from 'nodemailer';
import { ENV } from '../config/env.js';

export interface MailSendResult {
  sent: boolean;
  configured: boolean;
  error?: string;
}

function getTransporter() {
  if (!ENV.SMTP_CONFIGURED) return null;
  return nodemailer.createTransport({
    host: ENV.SMTP.host,
    port: ENV.SMTP.port,
    secure: ENV.SMTP.port === 465,
    auth: {
      user: ENV.SMTP.user,
      pass: ENV.SMTP.pass
    }
  });
}

export async function sendPasswordResetOtpEmail(toEmail: string, otp: string): Promise<MailSendResult> {
  const transporter = getTransporter();
  if (!transporter) {
    return { sent: false, configured: false };
  }
  try {
    await transporter.sendMail({
      from: ENV.SMTP.from,
      to: toEmail,
      subject: 'BUILDEX — Your 6-Digit Password Reset Code',
      text: `Your BUILDEX password reset verification code is: ${otp}\n\nThis code expires in 5 minutes and can only be used once. If you did not request this, you can safely ignore this email.`,
      html: `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #E8E7ED;border-radius:16px;background:#FFFFFF;color:#182238;">
        <h2 style="margin:0 0 8px;">BUILDEX Password Recovery</h2>
        <p style="font-size:14px;color:#657087;margin:0 0 20px;">Enter this 6-digit verification code to reset your password:</p>
        <div style="font-size:32px;font-weight:700;letter-spacing:10px;text-align:center;padding:16px;border-radius:12px;background:#F1EFFA;color:#182238;margin-bottom:20px;">${otp}</div>
        <p style="font-size:12px;color:#657087;margin:0;">This single-use code expires in <strong>5 minutes</strong>. If you did not request a password reset, please ignore this message.</p>
      </div>`
    });
    return { sent: true, configured: true };
  } catch (err: any) {
    console.error('[BUILDEX Mail] Failed to send OTP email:', err?.message);
    return { sent: false, configured: true, error: err?.message || 'SMTP send error' };
  }
}

export async function sendVerificationEmail(toEmail: string, verifyUrl: string): Promise<MailSendResult> {
  const transporter = getTransporter();
  if (!transporter) {
    return { sent: false, configured: false };
  }
  try {
    await transporter.sendMail({
      from: ENV.SMTP.from,
      to: toEmail,
      subject: 'BUILDEX — Verify Your Email Address',
      text: `Welcome to BUILDEX!\n\nVerify your email address by opening:\n${verifyUrl}\n\nThis link expires in 24 hours.`,
      html: `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #E8E7ED;border-radius:16px;background:#FFFFFF;color:#182238;">
        <h2 style="margin:0 0 8px;">Verify Your BUILDEX Account</h2>
        <p style="font-size:14px;color:#657087;margin:0 0 20px;">Click below to verify your email address and secure OAuth account linking:</p>
        <a href="${verifyUrl}" style="display:inline-block;padding:12px 24px;background:#182238;color:#FFFFFF;text-decoration:none;border-radius:10px;font-weight:600;font-size:14px;">Verify Email Address</a>
        <p style="font-size:12px;color:#657087;margin:20px 0 0;">This verification link expires in 24 hours.</p>
      </div>`
    });
    return { sent: true, configured: true };
  } catch (err: any) {
    console.error('[BUILDEX Mail] Failed to send verification email:', err?.message);
    return { sent: false, configured: true, error: err?.message || 'SMTP send error' };
  }
}
