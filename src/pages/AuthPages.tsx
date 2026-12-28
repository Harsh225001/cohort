import { useState } from 'react';
import { ArrowLeft, Mail, Lock, CheckCircle2, UserCheck } from 'lucide-react';
import { CohortIQLogo } from '../components/Logo.tsx';
import { Button, Input } from '../components/ui.tsx';
import { useApp } from '../context/AppContext.tsx';
import { apiRequest } from '../lib/api.ts';
import type { UserRole } from '../lib/types.ts';

export function AuthScreen() {
  const {
    authView,
    setAuthView,
    signInWithCredentials,
    signInWithDemo,
    registerAccount,
  } = useApp();

  const view = authView ?? 'login';
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('admin@vanguard.edu');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('TPO_ADMIN');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // Forgot / Reset states
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'register') {
        await registerAccount(name, email, password, role);
      } else {
        await signInWithCredentials(email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setBusy(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      const res = await apiRequest<{ message: string; previewResetCode?: string }>(
        '/api/auth/forgot-password',
        { method: 'POST', body: JSON.stringify({ email }) }
      );
      setMessage(res.message);
      if (res.previewResetCode) {
        setResetCode(res.previewResetCode);
      }
      setAuthView('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token: resetCode, newPassword }),
      });
      setMessage(res.message);
      setPassword('');
      setAuthView('login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F8FAFC]">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:col-span-6 hero-mesh text-white p-12 flex-col justify-between relative overflow-hidden">
        <CohortIQLogo dark />
        <div className="max-w-lg space-y-5 relative z-10">
          <h1 className="text-4xl font-bold tracking-tight leading-tight text-balance">
            Turn Student Performance Into Placement Intelligence.
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            Monitor cohort-wide readiness scores, uncover technical skill gaps with interactive heatmaps, launch targeted training interventions, and measure verified pre- and post-training outcomes.
          </p>
          <div className="grid grid-cols-3 gap-5 pt-6 border-t border-slate-800">
            <div>
              <p className="text-2xl font-bold font-mono tabular-nums text-white">5</p>
              <p className="text-xs text-slate-400 mt-0.5">Core placement skills tracked</p>
            </div>
            <div>
              <p className="text-2xl font-bold font-mono tabular-nums text-white">100%</p>
              <p className="text-xs text-slate-400 mt-0.5">Deterministic scoring formulas</p>
            </div>
            <div>
              <p className="text-2xl font-bold font-mono tabular-nums text-white">CSV</p>
              <p className="text-xs text-slate-400 mt-0.5">Validated raw ingestion</p>
            </div>
          </div>
        </div>
        <p className="text-xs text-slate-500">Cohort IQ · Training & Placement Intelligence Platform</p>
      </div>

      {/* Right Auth Form */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden">
            <CohortIQLogo />
          </div>

          {view === 'login' && (
            <div className="surface-card p-7 space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#0F172A]">
                  {mode === 'signin' ? 'Sign in to Cohort IQ' : 'Create institutional account'}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {mode === 'signin'
                    ? 'Enter your credentials or open a role workspace below.'
                    : 'Register a TPO/Admin or Training Instructor account.'}
                </p>
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {error}
                </div>
              )}
              {message && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{message}</span>
                </div>
              )}

              <form onSubmit={handleSignInSubmit} className="space-y-4">
                {mode === 'register' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                    <Input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Dr. Aditi Rao"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@institution.edu"
                      className="pl-9"
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-slate-700">Password</label>
                    {mode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setError('');
                          setMessage('');
                          setAuthView('forgot');
                        }}
                        className="text-xs font-medium text-indigo-600 hover:text-indigo-800 cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password (8+ characters)"
                      className="pl-9"
                    />
                  </div>
                </div>

                {mode === 'register' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Role</label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as UserRole)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F172A]"
                    >
                      <option value="TPO_ADMIN">TPO / Admin</option>
                      <option value="INSTRUCTOR">Training Instructor</option>
                    </select>
                  </div>
                )}

                {mode === 'signin' && (
                  <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    Remember me on this device
                  </label>
                )}

                <Button type="submit" variant="primary" className="w-full" disabled={busy}>
                  {busy ? 'Authenticating...' : mode === 'signin' ? 'Sign In' : 'Create Account'}
                </Button>
              </form>

              <div className="pt-4 border-t border-slate-100 space-y-2.5">
                <p className="text-[11px] font-medium text-slate-500 text-center">
                  Quick workspace preview access
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => signInWithDemo('TPO_ADMIN')}
                  >
                    <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
                    TPO / Admin
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => signInWithDemo('INSTRUCTOR')}
                  >
                    <UserCheck className="w-3.5 h-3.5 text-slate-500" />
                    Instructor
                  </Button>
                </div>
              </div>

              <p className="text-xs text-center text-slate-500">
                {mode === 'signin' ? "Don't have an account? " : 'Already registered? '}
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setMode((m) => (m === 'signin' ? 'register' : 'signin'));
                  }}
                  className="font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                >
                  {mode === 'signin' ? 'Create account' : 'Sign in'}
                </button>
              </p>
            </div>
          )}

          {view === 'forgot' && (
            <div className="surface-card p-7 space-y-5">
              <button
                type="button"
                onClick={() => setAuthView('login')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#0F172A] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
              </button>
              <div>
                <h2 className="text-xl font-bold text-[#0F172A]">Forgot password</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Enter your institutional email to generate a secure password reset code.
                </p>
              </div>
              {error && <p className="text-xs text-red-600 font-medium">{error}</p>}
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email address</label>
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@vanguard.edu"
                  />
                </div>
                <Button type="submit" variant="primary" className="w-full" disabled={busy}>
                  {busy ? 'Sending...' : 'Send Reset Code'}
                </Button>
              </form>
            </div>
          )}

          {view === 'reset' && (
            <div className="surface-card p-7 space-y-5">
              <button
                type="button"
                onClick={() => setAuthView('login')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#0F172A] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
              </button>
              <div>
                <h2 className="text-xl font-bold text-[#0F172A]">Reset password</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Enter your reset code and choose a new password (minimum 8 characters).
                </p>
              </div>
              {message && (
                <div className="p-3 rounded-lg bg-indigo-50 border border-indigo-200 text-xs text-indigo-800">
                  {message}
                </div>
              )}
              {error && <p className="text-xs text-red-600 font-medium">{error}</p>}
              <form onSubmit={handleResetSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Reset code</label>
                  <Input
                    required
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    className="font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">New password</label>
                  <Input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Choose a strong password"
                  />
                </div>
                <Button type="submit" variant="primary" className="w-full" disabled={busy}>
                  {busy ? 'Updating...' : 'Update Password'}
                </Button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
