
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API from '../api/api';

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: Email, 2: OTP + New Password
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [msg, setMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  React.useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  const handleSendOTP = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const res = await API.post('/auth/forgot-password', { email });
      setResetToken(res.data.resetToken);
      setStep(2);
      setMsg('✅ Password reset OTP sent to your email');
      setResendCooldown(60);
    } catch (err) {
      setMsg(err.response?.data?.error || '❌ Failed to send reset OTP');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    
    if (newPassword !== confirmPassword) {
      setMsg('❌ Passwords do not match');
      return;
    }

    if (newPassword.length < 6) {
      setMsg('❌ Password must be at least 6 characters');
      return;
    }

    if (otp.length !== 6) {
      setMsg('❌ Please enter a valid 6-digit OTP');
      return;
    }

    setIsLoading(true);
    try {
      await API.post('/auth/reset-password', {
        email,
        otp,
        newPassword,
        resetToken
      });

      setMsg('✅ Password reset successful! Redirecting to login...');
      setTimeout(() => navigate('/login'), 2000);

    } catch (err) {
      setMsg(err.response?.data?.error || '❌ Password reset failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setIsLoading(true);
    try {
      await API.post('/auth/resend-otp', { email, type: 'reset' });
      setMsg('✅ New OTP sent to your email');
      setResendCooldown(60);
    } catch (err) {
      setMsg(err.response?.data?.error || '❌ Failed to resend OTP');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b1220] text-white flex items-center justify-center p-4">
      <div className="bg-gray-900 p-8 rounded-xl shadow-lg w-full max-w-md">
        
        {step === 1 ? (
          // Step 1: Enter Email
          <>
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold mb-2">Reset Password</h2>
              <p className="text-gray-400 text-sm">
                Enter your email to receive a password reset code
              </p>
            </div>

            <form onSubmit={handleSendOTP}>
              <div className="mb-6">
                <label className="block mb-2 text-sm font-medium">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-600 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 py-3 rounded-lg font-semibold transition duration-200"
              >
                {isLoading ? 'Sending...' : 'Send Reset Code'}
              </button>
            </form>
          </>
        ) : (
          // Step 2: Verify OTP and Set New Password
          <>
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold mb-2">Reset Password</h2>
              <p className="text-gray-400 text-sm">
                Enter the 6-digit code sent to {email}
              </p>
            </div>

            <form onSubmit={handleResetPassword}>
              <div className="mb-4">
                <label className="block mb-2 text-sm font-medium">Verification Code</label>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  maxLength="6"
                  className="w-full p-3 text-center text-xl tracking-widest rounded-lg bg-gray-800 text-white border border-gray-600 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="mb-4">
                <label className="block mb-2 text-sm font-medium">New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  required
                  minLength="6"
                  className="w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-600 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="mb-6">
                <label className="block mb-2 text-sm font-medium">Confirm Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  required
                  minLength="6"
                  className="w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-600 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-600 py-3 rounded-lg font-semibold transition duration-200"
              >
                {isLoading ? 'Resetting...' : 'Reset Password'}
              </button>
            </form>

            <div className="mt-4 text-center">
              <button
                onClick={handleResendOTP}
                disabled={isLoading || resendCooldown > 0}
                className="text-blue-400 hover:text-blue-300 disabled:text-gray-500 text-sm"
              >
                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
              </button>
            </div>
          </>
        )}

        {msg && (
          <p className={`mt-4 text-center text-sm ${
            msg.includes('✅') ? 'text-green-400' : 'text-red-400'
          }`}>
            {msg}
          </p>
        )}

        <div className="mt-6 text-center">
          <Link to="/login" className="text-gray-400 hover:text-white text-sm">
            ← Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
