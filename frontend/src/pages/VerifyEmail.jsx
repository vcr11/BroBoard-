
import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import API from '../api/api';

const VerifyEmail = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [otp, setOtp] = useState('');
  const [msg, setMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const { email, verificationToken } = location.state || {};

  React.useEffect(() => {
    if (!email || !verificationToken) {
      navigate('/register');
    }
  }, [email, verificationToken, navigate]);

  React.useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!otp || otp.length !== 6) {
      setMsg('❌ Please enter a valid 6-digit OTP');
      return;
    }

    setIsLoading(true);
    try {
      const res = await API.post('/auth/verify-email', {
        email,
        otp,
        verificationToken
      });

      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      
      setMsg('✅ Email verified successfully! Redirecting...');
      setTimeout(() => navigate('/dashboard'), 2000);

    } catch (err) {
      console.error('Verification Error:', err);
      setMsg(err.response?.data?.error || '❌ Verification failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setIsLoading(true);
    try {
      await API.post('/auth/resend-otp', { email, type: 'verification' });
      setMsg('✅ New OTP sent to your email');
      setResendCooldown(60);
    } catch (err) {
      setMsg(err.response?.data?.error || '❌ Failed to resend OTP');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
    setOtp(value);
  };

  return (
    <div className="min-h-screen bg-[#0b1220] text-white flex items-center justify-center p-4">
      <div className="bg-gray-900 p-8 rounded-xl shadow-lg w-full max-w-md">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold mb-2">Verify Your Email</h2>
          <p className="text-gray-400 text-sm">
            We've sent a 6-digit verification code to
          </p>
          <p className="text-blue-400 font-semibold">{email}</p>
        </div>

        <form onSubmit={handleVerify}>
          <div className="mb-6">
            <label className="block mb-2 text-sm font-medium">Enter OTP</label>
            <input
              type="text"
              value={otp}
              onChange={handleOtpChange}
              placeholder="000000"
              maxLength="6"
              className="w-full p-3 text-center text-2xl tracking-widest rounded-lg bg-gray-800 text-white border border-gray-600 focus:border-blue-500 focus:outline-none"
              style={{ letterSpacing: '0.5rem' }}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || otp.length !== 6}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed py-3 rounded-lg font-semibold transition duration-200"
          >
            {isLoading ? 'Verifying...' : 'Verify Email'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-gray-400 text-sm mb-3">Didn't receive the code?</p>
          <button
            onClick={handleResendOTP}
            disabled={isLoading || resendCooldown > 0}
            className="text-blue-400 hover:text-blue-300 disabled:text-gray-500 disabled:cursor-not-allowed text-sm font-medium"
          >
            {resendCooldown > 0 
              ? `Resend in ${resendCooldown}s` 
              : 'Resend OTP'
            }
          </button>
        </div>

        {msg && (
          <p className={`mt-4 text-center text-sm ${
            msg.includes('✅') ? 'text-green-400' : 'text-red-400'
          }`}>
            {msg}
          </p>
        )}

        <div className="mt-6 text-center">
          <button
            onClick={() => navigate('/register')}
            className="text-gray-400 hover:text-white text-sm"
          >
            ← Back to Registration
          </button>
        </div>
      </div>
    </div>
  );
};

export default VerifyEmail;t VerifyEmail;
