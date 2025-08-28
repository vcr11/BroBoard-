
const crypto = require('crypto');
const nodemailer = require('nodemailer');

class OTPService {
  constructor() {
    this.otps = new Map(); // Store OTPs temporarily
  }

  generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  storeOTP(email, otp) {
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes
    this.otps.set(email, { otp, expiresAt });
    
    // Auto-cleanup after expiration
    setTimeout(() => {
      this.otps.delete(email);
    }, 10 * 60 * 1000);
  }

  verifyOTP(email, otp) {
    const stored = this.otps.get(email);
    if (!stored) return false;
    
    if (Date.now() > stored.expiresAt) {
      this.otps.delete(email);
      return false;
    }
    
    if (stored.otp === otp) {
      this.otps.delete(email);
      return true;
    }
    
    return false;
  }

  async sendOTP(email, otp) {
    try {
      // Create transporter - configure with your email service
      const transporter = nodemailer.createTransporter({
        service: 'gmail', // or your email service
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS
        }
      });

      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: email,
        subject: 'BroBoard - Email Verification Code',
        html: `
          <h2>Email Verification</h2>
          <p>Your verification code is: <strong>${otp}</strong></p>
          <p>This code will expire in 10 minutes.</p>
        `
      };

      await transporter.sendMail(mailOptions);
      return true;
    } catch (error) {
      console.error('Error sending OTP:', error);
      return false;
    }
  }
}

module.exports = new OTPService();
