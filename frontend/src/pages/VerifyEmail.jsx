
import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

const VerifyEmail = () => {
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const token = searchParams.get('token');
    
    if (!token) {
      setMsg('❌ Invalid verification link');
      setLoading(false);
      return;
    }

    verifyEmail(token);
  }, [searchParams]);

  const verifyEmail = async (token) => {
    try {
      const response = await fetch(`/api/auth/verify-email?token=${token}`, {
        method: 'GET',
      });

      const data = await response.json();

      if (response.ok) {
        setMsg('✅ Email verified successfully! You can now log in.');
        setTimeout(() => {
          navigate('/login');
        }, 3000);
      } else {
        setMsg(`❌ ${data.error || 'Email verification failed'}`);
      }
    } catch (error) {
      console.error('Email verification error:', error);
      setMsg('❌ An error occurred during verification');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-850 to-gray-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center">
        <h1 className="text-4xl font-bold text-white mb-2">BroBoard</h1>
        <p className="text-gray-400 mb-8">Professional Edition</p>

        <div className="bg-gray-800 rounded-lg p-8">
          <h2 className="text-2xl font-bold text-white mb-4">Email Verification</h2>
          
          {loading ? (
            <div className="text-gray-400">Verifying your email...</div>
          ) : (
            <div>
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
          )}
        </div>
      </div>
    </div>
  );
};

export default VerifyEmail;
