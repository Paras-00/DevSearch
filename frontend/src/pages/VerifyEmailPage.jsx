import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const [tokenInput, setTokenInput] = useState(searchParams.get('token') || '');
  const [status, setStatus] = useState('idle'); // idle | verifying | success | error
  const [message, setMessage] = useState('');
  const { refreshUser } = useAuth();

  const verify = async (tokenValue) => {
    if (!tokenValue) return;
    setStatus('verifying');
    try {
      const res = await api.post('/v1/auth/verify-email/', { token: tokenValue });
      setStatus('success');
      setMessage(res.data.message || 'Email verified successfully!');
      await refreshUser();
    } catch (err) {
      setStatus('error');
      setMessage(err.response?.data?.error?.message || err.response?.data?.detail || 'Invalid or expired verification token.');
    }
  };

  useEffect(() => {
    const urlToken = searchParams.get('token');
    if (urlToken) {
      verify(urlToken);
    }
  }, [searchParams]);

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-8 rounded-3xl shadow-xl space-y-6 text-center">
        {status === 'verifying' && (
          <div className="space-y-3 py-4">
            <Loader2 className="w-10 h-10 text-brand-500 animate-spin mx-auto" />
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">Verifying your email address...</p>
          </div>
        )}

        {status === 'success' && (
          <div className="space-y-4 py-2">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto border border-emerald-500/20">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Email Verified</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">{message}</p>
            <Link
              to="/projects"
              className="inline-block px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-sm font-semibold transition-all"
            >
              Continue to Platform
            </Link>
          </div>
        )}

        {(status === 'idle' || status === 'error') && (
          <div className="space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-brand-500/10 text-brand-500 flex items-center justify-center mx-auto border border-brand-500/20">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Verify Your Email</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Paste the verification token from your welcome email below.
              </p>
            </div>

            {status === 'error' && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs flex items-center gap-2 text-left">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{message}</span>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                verify(tokenInput.trim());
              }}
              className="space-y-3 text-left"
            >
              <input
                type="text"
                required
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="Paste verification token..."
                className="w-full bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-800 focus:outline-none focus:border-brand-500 font-mono"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-sm font-semibold transition-all"
              >
                Verify Email
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
