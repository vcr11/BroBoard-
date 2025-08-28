
const nodemailer = require('nodemailer');
const crypto = require('crypto');

class OTPService {
  constructor() {
    // In production, use environment variables for email configuration
    this.transporter = nodemailer.createTransport({
      service: 'gmail', // or your preferred email service
      auth: {
        user: process.env.EMAIL_USER || 'your-email@gmail.com',
        pass: process.env.EMAIL_APP_PASSWORD || 'your-app-password'
      }
    });
    
    // Store OTPs in memory (in production, use Redis)
    this.otpStore = new Map();
  }

  generateOTP() {
    return crypto.randomInt(100000, 999999).toString();
  }

  async sendOTP(email, otp, type = 'verification') {
    const subject = type === 'verification' ? 'Verify your BroBoard account' : 'Reset your BroBoard password';
    const message = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">BroBoard ${type === 'verification' ? 'Email Verification' : 'Password Reset'}</h2>
        <p>Your ${type} code is:</p>
        <div style="background: #f3f4f6; padding: 20px; text-align: center; font-size: 24px; font-weight: bold; color: #1f2937; border-radius: 8px; margin: 20px 0;">
          ${otp}
        </div>
        <p style="color: #6b7280;">This code will expire in 10 minutes.</p>
        <p style="color: #6b7280;">If you didn't request this, please ignore this email.</p>
      </div>
    `;

    try {
      await this.transporter.sendMail({
        from: process.env.EMAIL_USER || 'broboard@example.com',
        to: email,
        subject,
        html: message
      });
      return true;
    } catch (error) {
      console.error('Email sending error:', error);
      return false;
    }
  }

  storeOTP(email, otp, type = 'verification') {
    const key = `${email}_${type}`;
    this.otpStore.set(key, {
      otp,
      timestamp: Date.now(),
      attempts: 0
    });

    // Auto-expire after 10 minutes
    setTimeout(() => {
      this.otpStore.delete(key);
    }, 10 * 60 * 1000);
  }

  verifyOTP(email, otp, type = 'verification') {
    const key = `${email}_${type}`;
    const stored = this.otpStore.get(key);

    if (!stored) {
      return { success: false, error: 'OTP expired or not found' };
    }

    // Check attempts (max 3)
    if (stored.attempts >= 3) {
      this.otpStore.delete(key);
      return { success: false, error: 'Too many failed attempts' };
    }

    // Check expiry (10 minutes)
    if (Date.now() - stored.timestamp > 10 * 60 * 1000) {
      this.otpStore.delete(key);
      return { success: false, error: 'OTP expired' };
    }

    // Verify OTP
    if (stored.otp !== otp) {
      stored.attempts++;
      return { success: false, error: 'Invalid OTP' };
    }

    // Success - remove OTP
    this.otpStore.delete(key);
    return { success: true };
  }

  removeOTP(email, type = 'verification') {
    const key = `${email}_${type}`;
    this.otpStore.delete(key);
  }
}

export default new OTPService();
