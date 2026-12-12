import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, Loader2, CheckCircle2 } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import BrandLogo from '../../components/common/BrandLogo';
import AnimatedBrandBackdrop from '../../components/common/AnimatedBrandBackdrop';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const [showPwd, setShowPwd] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [loginSuccess, setLoginSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      email: localStorage.getItem('fb_remember_email') || '',
      password: '',
    },
  });

  const onSubmit = async (values) => {
    setError('');
    try {
      if (rememberMe) {
        localStorage.setItem('fb_remember_email', values.email);
      } else {
        localStorage.removeItem('fb_remember_email');
      }
      await login(values.email, values.password);
      setLoginSuccess(true);
      setTimeout(() => navigate('/dashboard'), reduced ? 0 : 280);
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Check your credentials.');
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-between overflow-hidden bg-[#04070D] p-4 sm:p-8">
      <AnimatedBrandBackdrop variant="auth" />

      <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-6 py-4">
        {/* Official FundingBridge Lockup */}
        <motion.div
          initial={reduced ? false : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="rounded-2xl border border-[#D9AD55]/25 bg-[#060A12]/75 px-5 py-2.5 backdrop-blur-md shadow-xl"
        >
          <BrandLogo variant="horizontal" darkBg />
        </motion.div>

        {/* Signature Smoked-Glass Card with Gold Border & Refracted Depth */}
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 18, scale: 0.97 }}
          animate={loginSuccess && !reduced ? { opacity: 0.92, scale: 0.99 } : { opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-[490px] rounded-[28px] p-7 sm:p-10 relative overflow-hidden"
          style={{
            background: 'linear-gradient(145deg, rgba(20, 29, 46, 0.56) 0%, rgba(11, 16, 28, 0.64) 100%)',
            backdropFilter: 'blur(26px)',
            WebkitBackdropFilter: 'blur(26px)',
            border: '1.5px solid rgba(217, 173, 85, 0.58)',
            boxShadow:
              '0 28px 80px rgba(0, 0, 0, 0.72), 0 0 36px rgba(217, 173, 85, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.12)',
          }}
        >
          <div className="text-center mb-7">
            <h1
              className="text-2xl sm:text-[26px] font-semibold tracking-[0.22em] text-[#E9C478] uppercase"
              style={{ fontFamily: "'Cinzel', 'Plus Jakarta Sans', serif" }}
            >
              LOGIN
            </h1>
            <p className="mt-1.5 text-xs text-slate-300/80">
              FundingBridge Enterprise Workspace
            </p>
          </div>

          {error && (
            <motion.div
              initial={reduced ? false : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 rounded-xl border border-rose-400/40 bg-rose-950/60 px-4 py-2.5 text-xs font-medium text-rose-200 text-center"
            >
              {error}
            </motion.div>
          )}

          {loginSuccess && (
            <motion.div
              initial={reduced ? false : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 rounded-xl border border-emerald-400/40 bg-emerald-950/60 px-4 py-2.5 text-xs font-semibold text-emerald-200 flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              Authenticated. Entering CRM Workspace...
            </motion.div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-200/90 mb-1.5 pl-1">
                Email address
              </label>
              <input
                type="email"
                autoComplete="email"
                {...register('email', {
                  required: 'Email address is required',
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: 'Enter a valid corporate email address',
                  },
                })}
                placeholder="name@fundingbridge.co.in"
                style={{ backgroundColor: 'rgba(143, 111, 61, 0.28)' }}
                className="w-full rounded-full border border-[#D9AD55]/35 px-4 py-2.5 text-sm text-white placeholder:text-amber-100/55 focus:border-[#F3D58B] focus:outline-none focus:ring-2 focus:ring-[#D9AD55]/30 transition"
              />
              {errors.email && <p className="mt-1 text-xs text-rose-300 pl-2">{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-200/90 mb-1.5 pl-1">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  autoComplete="current-password"
                  {...register('password', { required: 'Password is required' })}
                  placeholder="••••••••"
                  style={{ backgroundColor: 'rgba(143, 111, 61, 0.28)' }}
                  className="w-full rounded-full border border-[#D9AD55]/35 pl-4 pr-11 py-2.5 text-sm text-white placeholder:text-amber-100/55 focus:border-[#F3D58B] focus:outline-none focus:ring-2 focus:ring-[#D9AD55]/30 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-amber-100/70 hover:text-gold-300 transition"
                  aria-label="Toggle password visibility"
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-xs text-rose-300 pl-2">{errors.password.message}</p>}
            </div>

            <div className="flex items-center justify-between pt-1 px-1 text-xs">
              <label className="inline-flex items-center gap-2 text-slate-200/90 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-[#D9AD55]/60 bg-transparent text-[#D9AD55] focus:ring-[#D9AD55]/40"
                />
                Remember me
              </label>
              <Link
                to="/forgot-password"
                className="font-medium text-slate-300 hover:text-[#F3D58B] transition"
              >
                Forgot password?
              </Link>
            </div>

            <div className="pt-3 flex justify-center">
              <button
                type="submit"
                disabled={isSubmitting || loginSuccess}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#E6C378] via-[#D9AD55] to-[#C2923A] px-10 py-2.5 text-xs font-extrabold tracking-[0.14em] uppercase text-[#0B1929] shadow-[0_8px_28px_rgba(217,173,85,0.38)] hover:shadow-[0_12px_34px_rgba(217,173,85,0.55)] hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 transition-all duration-150"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Authenticating
                  </>
                ) : (
                  'SIGN IN'
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>

      <footer className="relative z-10 text-center text-[11px] text-slate-400/80">
        © {new Date().getFullYear()} FundingBridge Business Solutions Private Limited. All rights reserved.
      </footer>
    </div>
  );
}
