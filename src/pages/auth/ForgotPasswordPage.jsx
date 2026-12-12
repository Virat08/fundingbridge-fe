import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, KeyRound } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import api from '../../services/api';
import BrandLogo from '../../components/common/BrandLogo';
import AnimatedBrandBackdrop from '../../components/common/AnimatedBrandBackdrop';

export default function ForgotPasswordPage() {
  const reduced = useReducedMotion();
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get('token') || '';
  const [step, setStep] = useState(initialToken ? 'reset' : 'request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequest = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setMessage(res.data.message);
      if (res.data.data?.devResetToken) {
        setToken(res.data.data.devResetToken);
      }
      setStep('reset');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to process request');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const res = await api.post('/auth/reset-password', { token, newPassword });
      setMessage(res.data.message);
      setStep('done');
    } catch (err) {
      setError(err.response?.data?.message || 'Password reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-between overflow-hidden bg-[#04070D] p-6">
      <AnimatedBrandBackdrop variant="auth" />
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-6">
        <div className="rounded-2xl border border-[#D9AD55]/25 bg-[#060A12]/75 px-5 py-2.5 backdrop-blur-md shadow-xl">
          <BrandLogo variant="horizontal" darkBg />
        </div>

        <motion.div
          initial={reduced ? false : { opacity: 0, y: 14, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.3 }}
          className="w-full max-w-md rounded-[26px] p-8"
          style={{
            background: 'linear-gradient(145deg, rgba(20, 29, 46, 0.62) 0%, rgba(11, 16, 28, 0.72) 100%)',
            backdropFilter: 'blur(26px)',
            WebkitBackdropFilter: 'blur(26px)',
            border: '1.5px solid rgba(217, 173, 85, 0.55)',
            boxShadow: '0 24px 64px rgba(0, 0, 0, 0.68)',
          }}
        >
          <h2 className="text-lg font-bold text-[#F3D58B] flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-[#D9AD55]" /> Password Recovery
          </h2>

          {error && <div className="mt-4 rounded-xl bg-rose-950/60 border border-rose-400/40 p-3 text-xs text-rose-200">{error}</div>}
          {message && (
            <div className="mt-4 rounded-xl bg-emerald-950/60 border border-emerald-400/40 p-3 text-xs text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-400" />
              <span>{message}</span>
            </div>
          )}

          {step === 'request' && (
            <form onSubmit={handleRequest} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-200/90 mb-1.5 pl-1">
                  Registered Corporate Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{ backgroundColor: 'rgba(143, 111, 61, 0.28)' }}
                  className="w-full rounded-full border border-[#D9AD55]/35 px-4 py-2.5 text-sm text-white placeholder:text-amber-100/55 focus:border-[#F3D58B] focus:outline-none"
                  placeholder="employee@fundingbridge.co.in"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-gradient-to-r from-[#E6C378] via-[#D9AD55] to-[#C2923A] py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#0B1929]"
              >
                {loading ? 'Sending...' : 'Request Reset Token'}
              </button>
            </form>
          )}

          {step === 'reset' && (
            <form onSubmit={handleReset} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-200/90 mb-1.5 pl-1">Reset Token</label>
                <input
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  style={{ backgroundColor: 'rgba(143, 111, 61, 0.28)' }}
                  className="w-full rounded-full border border-[#D9AD55]/35 px-4 py-2.5 font-mono text-xs text-white focus:border-[#F3D58B] focus:outline-none"
                  placeholder="Paste reset token"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-200/90 mb-1.5 pl-1">New Password (min 8 chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  style={{ backgroundColor: 'rgba(143, 111, 61, 0.28)' }}
                  className="w-full rounded-full border border-[#D9AD55]/35 px-4 py-2.5 text-sm text-white focus:border-[#F3D58B] focus:outline-none"
                  placeholder="••••••••"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-gradient-to-r from-[#E6C378] via-[#D9AD55] to-[#C2923A] py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#0B1929]"
              >
                {loading ? 'Updating...' : 'Reset Password'}
              </button>
            </form>
          )}

          <div className="mt-6 text-center">
            <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-[#F3D58B] transition">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
            </Link>
          </div>
        </motion.div>
      </div>
      <footer className="relative z-10 pt-4 text-center text-[11px] text-slate-400/80">
        © {new Date().getFullYear()} FundingBridge Business Solutions Private Limited. All rights reserved.
      </footer>
    </div>
  );
}
