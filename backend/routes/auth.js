import express from 'express';
import { userDB } from '../models/database.js';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import protect from '../middleware/auth.js';
import otpService from '../services/otpService.js';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

dotenv.config();

const router = express.Router();

// 🔑 Generate JWT Token
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });
};

// ✅ Step 1: Initial Registration (sends OTP)
router.post('/register', async (req, res) => {
  const { name, email, password, groupCode } = req.body;

  try {
    // Validate input
    if (!name || !email || !password || !groupCode) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    // Check if user already exists
    const existingUser = await userDB.findByEmail(email);
    if (existingUser && existingUser.isEmailVerified) {
      return res.status(400).json({ error: 'User already exists with this email' });
    }

    // Generate OTP
    const otp = otpService.generateOTP();

    // Send OTP email
    const emailSent = await otpService.sendOTP(email, otp, 'verification');
    if (!emailSent) {
      return res.status(500).json({ error: 'Failed to send verification email' });
    }

    // Store OTP
    otpService.storeOTP(email, otp, 'verification');

    // Store user data temporarily (or update existing unverified user)
    const verificationToken = crypto.randomBytes(32).toString('hex');

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create or update user (but don't mark as verified yet)
    let user;
    if (existingUser) {
      // Update existing unverified user
      user = await userDB.update(existingUser._id, {
        name,
        password: hashedPassword,
        groupCode,
        emailVerificationToken: otp,
      });
    } else {
      // Create new user
      user = await userDB.create({
        name,
        email,
        password: hashedPassword,
        groupCode,
        isEmailVerified: false,
        emailVerificationToken: otp,
        createdAt: new Date(),
      });
    }


    res.status(200).json({
      success: true,
      message: 'Registration initiated. Please check your email for OTP verification.',
      email,
      verificationToken
    });

  } catch (err) {
    console.error('Registration Error:', err);
    res.status(500).json({ error: 'Server error during registration' });
  }
});

// ✅ Step 2: Verify OTP and Complete Registration
router.post('/verify-email', async (req, res) => {
  const { email, otp, verificationToken } = req.body;

  try {
    // Verify OTP
    const otpResult = otpService.verifyOTP(email, otp, 'verification');
    if (!otpResult.success) {
      return res.status(400).json({ error: otpResult.error });
    }

    // Find and verify user
    const user = await userDB.findByEmail(email);

    if (!user || user.emailVerificationToken !== otp) {
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }

    // Mark user as verified and clear the token
    await userDB.update(user._id, {
      isEmailVerified: true,
      emailVerificationToken: undefined,
    });


    // Generate JWT token
    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: 'Email verified successfully! Welcome to BroBoard!',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        groupCode: user.groupCode,
        isEmailVerified: user.isEmailVerified
      },
      token
    });

  } catch (err) {
    console.error('Email verification error:', err);
    res.status(500).json({ error: 'Server error during email verification' });
  }
});

// ✅ Resend OTP
router.post('/resend-otp', async (req, res) => {
  const { email, type = 'verification' } = req.body;

  try {
    const user = await userDB.findByEmail(email);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (type === 'verification' && user.isEmailVerified) {
      return res.status(400).json({ error: 'Email already verified' });
    }

    // Generate new OTP
    const otp = otpService.generateOTP();

    // Send OTP
    const emailSent = await otpService.sendOTP(email, otp, type);
    if (!emailSent) {
      return res.status(500).json({ error: 'Failed to send OTP email' });
    }

    // Store OTP
    otpService.storeOTP(email, otp, type);

    res.status(200).json({
      success: true,
      message: 'OTP sent successfully'
    });

  } catch (err) {
    console.error('Resend OTP error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ✅ Login with email verification check
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await userDB.findByEmail(email);

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (!user.isEmailVerified) {
      return res.status(401).json({ 
        error: 'Please verify your email before logging in',
        needsVerification: true,
        email: user.email
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = generateToken(user._id);

    res.json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        groupCode: user.groupCode,
        isEmailVerified: user.isEmailVerified
      },
      token
    });

  } catch (err) {
    console.error('Login Error:', err);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// ✅ Forgot Password - Send OTP
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;

  try {
    const user = await userDB.findByEmail(email);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.isEmailVerified) {
      return res.status(400).json({ error: 'Please verify your email first' });
    }

    // Generate OTP for password reset
    const otp = otpService.generateOTP();
    const resetToken = crypto.randomBytes(32).toString('hex');

    // Send OTP email
    const emailSent = await otpService.sendOTP(email, otp, 'reset');
    if (!emailSent) {
      return res.status(500).json({ error: 'Failed to send reset email' });
    }

    // Store OTP
    otpService.storeOTP(email, otp, 'reset');

    // Store reset token
    otpService.storeOTP(email, otp, 'reset');

    await userDB.update(user._id, {
      passwordResetToken: otp,
      passwordResetExpires: Date.now() + 10 * 60 * 1000, // 10 minutes
    });

    res.status(200).json({
      success: true,
      message: 'Password reset OTP sent to your email',
      resetToken
    });

  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ✅ Reset Password - Verify OTP and Set New Password
router.post('/reset-password', async (req, res) => {
  const { email, otp, newPassword, resetToken } = req.body;

  try {
    // Verify OTP
    const otpResult = otpService.verifyOTP(email, otp, 'reset');
    if (!otpResult.success) {
      return res.status(400).json({ error: otpResult.error });
    }

    // Find user with valid reset token
    const user = await userDB.findByEmail(email);

    if (!user || 
        user.passwordResetToken !== otp || 
        !user.passwordResetExpires || 
        Date.now() > user.passwordResetExpires) {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }

    // Validate new password
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update password and clear reset token
    await userDB.update(user._id, {
      password: hashedPassword,
      passwordResetToken: undefined,
      passwordResetExpires: undefined,
    });

    res.status(200).json({
      success: true,
      message: 'Password reset successful! Please login with your new password.'
    });

  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ✅ Get current logged-in user
router.get('/profile', protect, async (req, res) => {
  try {
    const user = await userDB.findById(req.user._id); // Assuming findById exists in userDB
    // Select('-password') equivalent might not be directly available,
    // so we'll assume the fetched user object doesn't include the password if it's not exposed by userDB.
    // If it does, you might need to filter it out manually.
    res.json(user);
  } catch (err) {
    console.error('Profile Fetch Error:', err);
    res.status(500).json({ error: 'Cannot fetch user profile' });
  }
});

// ✅ Alternative route for /me
router.get('/me', protect, async (req, res) => {
  try {
    const user = await userDB.findById(req.user._id); // Assuming findById exists in userDB
    // Similar to /profile, handle password exclusion if necessary.
    res.json(user);
  } catch (err) {
    console.error('Profile Fetch Error:', err);
    res.status(500).json({ error: 'Cannot fetch user profile' });
  }
});

export default router;