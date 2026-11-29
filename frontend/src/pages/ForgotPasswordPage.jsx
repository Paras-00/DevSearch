import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../services/api';
import { PageShell } from '../components/common/MotionPrimitives';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/v1/auth/password-reset/', { email: email.trim() });
      setSent(true);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Unable to process reset request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md surface-elevated p-8 rounded-3xl space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-brand-500/10 text-brand-500 flex items-center justify-center border border-brand-500/20 mx-auto">
            <Mail className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-zinc-900 dark:text-white">Reset your password</h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Enter your email address and we will send password reset instructions.
          </p>
        </div>

        {sent ? (
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-300 text-xs space-y-2 text-center">
            <CheckCircle2 className="w-7 h-7 mx-auto text-emerald-500" />
            <p className="font-semibold">Check your inbox</p>
            <p>
              If an account matches <span className="font-mono">{email}</span>, reset instructions have been dispatched.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Email address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="developer@example.com"
                className="w-full bg-zinc-50 dark:bg-obsidian-950 text-sm text-zinc-900 dark:text-zinc-100 px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-white/10 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-sm transition-all disabled:opacity-50"
            >
              {loading ? 'Sending...' : 'Send Reset Instructions'}
            </button>
          </form>
        )}

        <div className="text-center">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-brand-500 font-medium">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to sign in
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
